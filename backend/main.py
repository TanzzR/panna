from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, LargeZipFile, ZipFile, ZipInfo

from docx import Document
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pypdf import PdfReader
from starlette.responses import JSONResponse

if __package__:
    from .clause_analysis import analyze_extraction
else:
    from clause_analysis import analyze_extraction

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_MULTIPART_OVERHEAD = 64 * 1024
MAX_REQUEST_SIZE = MAX_FILE_SIZE + MAX_MULTIPART_OVERHEAD
MAX_DOCX_MEMBERS = 2_000
MAX_DOCX_UNCOMPRESSED_SIZE = 100 * 1024 * 1024
MAX_DOCX_MEMBER_RATIO = 200
MIN_DOCX_RATIO_CHECK_SIZE = 1024 * 1024
MAX_PDF_PAGES = 500
MAX_EXTRACTED_TEXT_CHARS = 5_000_000


class _RequestBodyTooLarge(BaseException):
    pass


class RequestSizeLimitMiddleware:
    def __init__(self, app, max_request_size: int):
        self.app = app
        self.max_request_size = max_request_size

    async def send_error_response(
        self, scope, receive, send, status_code: int, detail: str
    ):
        response = JSONResponse(
            status_code=status_code,
            content={"detail": detail},
            headers={"Connection": "close"},
        )
        await response(scope, receive, send)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        content_lengths = [
            value
            for name, value in scope.get("headers", [])
            if name.lower() == b"content-length"
        ]
        if len(content_lengths) > 1:
            await self.send_error_response(
                scope, receive, send, 400, "Duplicate Content-Length headers."
            )
            return

        if content_lengths:
            content_length = content_lengths[0]
            if not content_length.isdigit():
                await self.send_error_response(
                    scope, receive, send, 400, "Invalid Content-Length header."
                )
                return

            if int(content_length) > self.max_request_size:
                await self.send_error_response(
                    scope, receive, send, 413, "The request body is too large."
                )
                return

        received_bytes = 0

        async def receive_with_limit():
            nonlocal received_bytes
            message = await receive()
            if message["type"] == "http.request":
                received_bytes += len(message.get("body", b""))
                if received_bytes > self.max_request_size:
                    raise _RequestBodyTooLarge
            return message

        response_started = False

        async def send_with_tracking(message):
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, receive_with_limit, send_with_tracking)
        except _RequestBodyTooLarge:
            if not response_started:
                await self.send_error_response(
                    scope, receive, send, 413, "The request body is too large."
                )


app = FastAPI(title="Panna API")
app.add_middleware(
    RequestSizeLimitMiddleware, max_request_size=MAX_REQUEST_SIZE
)


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Panna",
        "message": "Panna API is running.",
    }


def sanitize_filename(filename: str, document_type: str) -> str:
    basename = filename.replace("\\", "/").rsplit("/", 1)[-1]
    basename = "".join(
        character for character in basename if character.isprintable()
    ).strip(" .")

    if not basename:
        return f"document.{document_type}"

    extension = Path(basename).suffix
    if extension.lower() != f".{document_type}":
        raise HTTPException(
            status_code=415,
            detail="The file extension does not match its actual format.",
        )

    stem = basename[: -len(extension)]
    return stem[: 255 - len(extension)] + extension


def detect_document_type(contents: bytes) -> str:
    if b"%PDF-" in contents[:1024]:
        document_type = "pdf"
    elif contents.startswith((b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")):
        try:
            with ZipFile(BytesIO(contents)) as archive:
                names = set(archive.namelist())
        except BadZipFile as error:
            raise HTTPException(
                status_code=400, detail="The uploaded document is malformed."
            ) from error

        if "[Content_Types].xml" not in names or "word/document.xml" not in names:
            raise HTTPException(
                status_code=415, detail="Only PDF and DOCX files are supported."
            )
        document_type = "docx"
    else:
        raise HTTPException(
            status_code=415, detail="Only PDF and DOCX files are supported."
        )

    return document_type


def check_docx_archive_limits(members: list[ZipInfo]) -> None:
    if len(members) > MAX_DOCX_MEMBERS:
        raise HTTPException(
            status_code=413, detail="The DOCX archive contains too many files."
        )

    total_uncompressed_size = 0
    for member in members:
        total_uncompressed_size += member.file_size
        if total_uncompressed_size > MAX_DOCX_UNCOMPRESSED_SIZE:
            raise HTTPException(
                status_code=413,
                detail="The DOCX archive expands beyond the allowed size.",
            )

        if (
            member.file_size >= MIN_DOCX_RATIO_CHECK_SIZE
            and member.file_size / max(member.compress_size, 1)
            > MAX_DOCX_MEMBER_RATIO
        ):
            raise HTTPException(
                status_code=413,
                detail="The DOCX archive has a suspicious compression ratio.",
            )


def validate_docx_archive(contents: bytes) -> None:
    try:
        with ZipFile(BytesIO(contents)) as archive:
            members = archive.infolist()
            check_docx_archive_limits(members)
            names = {member.filename for member in members}

            if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                raise HTTPException(
                    status_code=415, detail="Only PDF and DOCX files are supported."
                )

            if archive.testzip() is not None:
                raise HTTPException(
                    status_code=400, detail="The DOCX archive is malformed."
                )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=400, detail="The DOCX archive is malformed or unreadable."
        ) from None


def extract_pdf(contents: bytes, filename: str) -> dict:
    try:
        reader = PdfReader(BytesIO(contents), strict=False)
        if reader.is_encrypted:
            raise HTTPException(
                status_code=422,
                detail="Password-protected PDF files are not supported.",
            )

        page_count = len(reader.pages)
        if page_count > MAX_PDF_PAGES:
            raise HTTPException(
                status_code=413,
                detail=f"PDF files must have {MAX_PDF_PAGES} pages or fewer.",
            )

        pages = []
        extracted_characters = 0
        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            extracted_characters += len(text)
            if extracted_characters > MAX_EXTRACTED_TEXT_CHARS:
                raise HTTPException(
                    status_code=413,
                    detail="The extracted PDF text exceeds the allowed size.",
                )
            pages.append({"page": page_number, "text": text})
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=400, detail="The PDF document is malformed or unreadable."
        ) from None

    if not pages:
        raise HTTPException(status_code=400, detail="The PDF document has no pages.")

    if not any(page["text"].strip() for page in pages):
        raise HTTPException(
            status_code=422,
            detail=(
                "No selectable text was found in the PDF. "
                "Scanned-document OCR is not supported yet."
            ),
        )

    return {
        "filename": filename,
        "file_type": "pdf",
        "pages": pages,
        "text": "\n\n".join(page["text"] for page in pages),
    }


def extract_docx(contents: bytes, filename: str) -> dict:
    validate_docx_archive(contents)

    try:
        document = Document(BytesIO(contents))
        blocks = []
        text_blocks = []
        extracted_characters = 0

        def append_text_block(parts: list[str], separator: str) -> None:
            nonlocal extracted_characters
            block_length = sum(len(part) for part in parts)
            block_length += len(separator) * max(len(parts) - 1, 0)
            next_length = extracted_characters + block_length
            if text_blocks:
                next_length += 1
            if next_length > MAX_EXTRACTED_TEXT_CHARS:
                raise HTTPException(
                    status_code=413,
                    detail="The extracted document text exceeds the allowed size.",
                )

            text_blocks.append(separator.join(parts))
            extracted_characters = next_length

        for child in document.element.body.iterchildren():
            if isinstance(child, CT_P):
                text = Paragraph(child, document).text.strip()
                if text:
                    append_text_block([text], "")
                    blocks.append({"type": "paragraph", "text": text})
            elif isinstance(child, CT_Tbl):
                table = Table(child, document)
                rows = []
                pending_empty_rows = 0
                table_has_text = False

                for row in table.rows:
                    cells = []
                    row_length = 0
                    for cell in row.cells:
                        cell_text = cell.text.strip()
                        if cells:
                            row_length += len(" | ")
                        row_length += len(cell_text)
                        if row_length > MAX_EXTRACTED_TEXT_CHARS:
                            raise HTTPException(
                                status_code=413,
                                detail="The extracted document text exceeds the allowed size.",
                            )
                        cells.append(cell_text)

                        if cell_text and not table_has_text:
                            for empty_row in rows[:pending_empty_rows]:
                                append_text_block(empty_row, " | ")
                            pending_empty_rows = 0
                            table_has_text = True

                        if table_has_text:
                            next_length = extracted_characters + row_length
                            if text_blocks:
                                next_length += 1
                            if next_length > MAX_EXTRACTED_TEXT_CHARS:
                                raise HTTPException(
                                    status_code=413,
                                    detail="The extracted document text exceeds the allowed size.",
                                )

                    rows.append(cells)
                    if table_has_text:
                        append_text_block(cells, " | ")
                    else:
                        pending_empty_rows += 1

                if table_has_text:
                    blocks.append({"type": "table", "rows": rows})
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=400, detail="The DOCX document is malformed or unreadable."
        ) from None

    if not blocks:
        raise HTTPException(
            status_code=422, detail="No text could be extracted from the DOCX document."
        )

    return {
        "filename": filename,
        "file_type": "docx",
        "content": blocks,
        "text": "\n".join(text_blocks),
    }


async def _extract_uploaded_document(file: UploadFile) -> dict:
    contents = await file.read(MAX_FILE_SIZE + 1)

    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Files must be 10 MB or smaller.")

    document_type = detect_document_type(contents)
    filename = sanitize_filename(file.filename or "", document_type)
    if document_type == "pdf":
        return extract_pdf(contents, filename)
    return extract_docx(contents, filename)


@app.post("/documents/extract")
async def extract_document(file: UploadFile = File(...)):
    return await _extract_uploaded_document(file)


@app.post("/documents/analyze")
async def analyze_document(
    file: UploadFile = File(...),
    explanation_language: str = Form("en"),
):
    if explanation_language not in ("en", "hi"):
        raise HTTPException(
            status_code=400,
            detail="explanation_language must be 'en' or 'hi'.",
        )

    extraction = await _extract_uploaded_document(file)
    analysis = analyze_extraction(extraction, language=explanation_language)
    return {**extraction, **analysis}
