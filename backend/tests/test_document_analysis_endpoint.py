import asyncio
import json
import unittest
from io import BytesIO
from unittest.mock import patch

from docx import Document

import main
from main import MAX_FILE_SIZE, app


class DocumentAnalysisEndpointTests(unittest.TestCase):
    def make_pdf(self, text):
        stream = (
            b"BT /F1 12 Tf 72 720 Td ("
            + text.encode("ascii")
            + b") Tj ET"
        )
        objects = [
            b"<< /Type /Catalog /Pages 2 0 R >>",
            b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
            b"<< /Length "
            + str(len(stream)).encode("ascii")
            + b" >>\nstream\n"
            + stream
            + b"\nendstream",
        ]
        contents = bytearray(b"%PDF-1.4\n")
        offsets = [0]
        for object_number, object_contents in enumerate(objects, start=1):
            offsets.append(len(contents))
            contents.extend(
                f"{object_number} 0 obj\n".encode("ascii")
                + object_contents
                + b"\nendobj\n"
            )

        xref_offset = len(contents)
        contents.extend(
            f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii")
        )
        for offset in offsets[1:]:
            contents.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
        contents.extend(
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n".encode("ascii")
        )
        return bytes(contents)

    def make_docx(self, paragraph_text, table_text):
        document = Document()
        document.add_paragraph(paragraph_text)
        table = document.add_table(rows=1, cols=1)
        table.cell(0, 0).text = table_text
        output = BytesIO()
        document.save(output)
        return output.getvalue()

    def post_file(self, path, filename, contents, explanation_language=None):
        boundary = "panna-test-boundary"
        body = (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            "Content-Type: application/octet-stream\r\n\r\n"
        ).encode("ascii") + contents + f"\r\n--{boundary}--\r\n".encode("ascii")
        if explanation_language is not None:
            body = body[:-len(f"--{boundary}--\r\n".encode("ascii"))]
            body += (
                f"--{boundary}\r\n"
                'Content-Disposition: form-data; name="explanation_language"\r\n\r\n'
                f"{explanation_language}\r\n"
                f"--{boundary}--\r\n"
            ).encode("ascii")

        request_messages = [
            {"type": "http.request", "body": body, "more_body": False}
        ]
        response_messages = []

        async def receive():
            if request_messages:
                return request_messages.pop(0)
            return {"type": "http.disconnect"}

        async def send(message):
            response_messages.append(message)

        path_bytes = path.encode("ascii")
        scope = {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.3"},
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": path,
            "raw_path": path_bytes,
            "query_string": b"",
            "root_path": "",
            "headers": [
                (b"host", b"testserver"),
                (
                    b"content-type",
                    f"multipart/form-data; boundary={boundary}".encode("ascii"),
                ),
                (b"content-length", str(len(body)).encode("ascii")),
            ],
            "client": ("testclient", 123),
            "server": ("testserver", 80),
        }
        asyncio.run(app(scope, receive, send))

        status = next(
            message["status"]
            for message in response_messages
            if message["type"] == "http.response.start"
        )
        response_body = b"".join(
            message.get("body", b"")
            for message in response_messages
            if message["type"] == "http.response.body"
        )
        return status, json.loads(response_body)

    def test_pdf_analysis_returns_findings_and_original_metadata_once(self):
        text = "The Borrower shall pay $500 within 30 days after receipt."
        with patch("main.extract_pdf", wraps=main.extract_pdf) as extract_pdf:
            with patch(
                "main.analyze_extraction", wraps=main.analyze_extraction
            ) as analyze_extraction:
                status, response = self.post_file(
                    "/documents/analyze",
                    "agreement.pdf",
                    self.make_pdf(text),
                )

        self.assertEqual(status, 200)
        self.assertEqual(
            set(response),
            {"filename", "file_type", "pages", "text", "findings", "counter_questions"},
        )
        self.assertEqual(response["filename"], "agreement.pdf")
        self.assertEqual(response["file_type"], "pdf")
        self.assertEqual(response["pages"], [{"page": 1, "text": text}])
        self.assertEqual(response["text"], text)
        findings_by_category = {
            finding["category"]: finding for finding in response["findings"]
        }
        self.assertEqual(
            findings_by_category["payment_obligation"]["source"],
            {"kind": "pdf", "page": 1},
        )
        self.assertIn(
            "explicitly states a payment obligation",
            findings_by_category["payment_obligation"]["explanation"],
        )
        self.assertEqual(
            findings_by_category["deadline"]["source"],
            {"kind": "pdf", "page": 1},
        )
        self.assertEqual(len(response["counter_questions"]), 2)
        extract_pdf.assert_called_once()
        analyze_extraction.assert_called_once_with(
            unittest.mock.ANY, language="en"
        )

    def test_analysis_accepts_hindi_explanation_language(self):
        text = "The Borrower shall pay $500 within 30 days after receipt."
        status, response = self.post_file(
            "/documents/analyze",
            "agreement.pdf",
            self.make_pdf(text),
            explanation_language="hi",
        )

        self.assertEqual(status, 200)
        payment_finding = next(
            finding
            for finding in response["findings"]
            if finding["category"] == "payment_obligation"
        )
        self.assertEqual(payment_finding["source_text"], text)
        self.assertEqual(
            payment_finding["source"],
            {"kind": "pdf", "page": 1},
        )
        self.assertIn("भुगतान", payment_finding["explanation"])
        self.assertTrue(
            all(
                any("\u0900" <= char <= "\u097f" for char in question)
                for question in response["counter_questions"]
            )
        )

    def test_analysis_rejects_unsupported_explanation_language(self):
        with patch("main.extract_pdf") as extract_pdf:
            status, response = self.post_file(
                "/documents/analyze",
                "agreement.pdf",
                self.make_pdf("The Borrower shall pay $500."),
                explanation_language="fr",
            )

        self.assertEqual(status, 400)
        self.assertEqual(
            response["detail"],
            "explanation_language must be 'en' or 'hi'.",
        )
        extract_pdf.assert_not_called()

    def test_docx_analysis_returns_findings_and_table_locator_once(self):
        paragraph = "The Supplier must deliver within 10 days after receipt."
        table_text = (
            "The Borrower grants a security interest in equipment to secure the loan."
        )
        with patch("main.extract_docx", wraps=main.extract_docx) as extract_docx:
            with patch(
                "main.analyze_extraction", wraps=main.analyze_extraction
            ) as analyze_extraction:
                status, response = self.post_file(
                    "/documents/analyze",
                    "agreement.docx",
                    self.make_docx(paragraph, table_text),
                )

        self.assertEqual(status, 200)
        self.assertEqual(
            set(response),
            {"filename", "file_type", "content", "text", "findings", "counter_questions"},
        )
        self.assertEqual(response["filename"], "agreement.docx")
        self.assertEqual(response["file_type"], "docx")
        findings_by_category = {
            finding["category"]: finding for finding in response["findings"]
        }
        self.assertEqual(
            findings_by_category["deadline"]["source"],
            {"kind": "docx", "block_index": 0, "block_type": "paragraph"},
        )
        self.assertEqual(
            findings_by_category["collateral_security"]["source"],
            {
                "kind": "docx",
                "block_index": 1,
                "block_type": "table",
                "row_index": 0,
                "cell_index": 0,
            },
        )
        self.assertEqual(len(response["counter_questions"]), 2)
        extract_docx.assert_called_once()
        analyze_extraction.assert_called_once()

    def test_extract_endpoint_response_contracts_are_unchanged(self):
        pdf_text = "The Borrower shall pay $500."
        docx_text = "The Supplier must deliver within 10 days after receipt."
        cases = (
            (
                "agreement.pdf",
                self.make_pdf(pdf_text),
                "extract_pdf",
                {"filename", "file_type", "pages", "text"},
            ),
            (
                "agreement.docx",
                self.make_docx(docx_text, ""),
                "extract_docx",
                {"filename", "file_type", "content", "text"},
            ),
        )
        for filename, contents, extractor_name, expected_keys in cases:
            with self.subTest(filename=filename):
                with patch(
                    f"main.{extractor_name}",
                    wraps=getattr(main, extractor_name),
                ) as extractor:
                    with patch("main.analyze_extraction") as analyze_extraction:
                        status, response = self.post_file(
                            "/documents/extract", filename, contents
                        )

                self.assertEqual(status, 200)
                self.assertEqual(set(response), expected_keys)
                self.assertEqual(response["filename"], filename)
                extractor.assert_called_once()
                analyze_extraction.assert_not_called()

    def test_validation_errors_and_upload_limit_match_both_endpoints(self):
        cases = (
            ("empty.pdf", b"", 400),
            ("large.pdf", b"x" * (MAX_FILE_SIZE + 1), 413),
            ("malformed.pdf", b"%PDF-1.4\nnot a valid PDF", 400),
            ("notes.txt", b"not a supported document", 415),
            ("mismatched.docx", self.make_pdf("text"), 415),
        )
        for filename, contents, expected_status in cases:
            with self.subTest(filename=filename):
                responses = [
                    self.post_file(path, filename, contents)
                    for path in ("/documents/extract", "/documents/analyze")
                ]
                self.assertEqual(
                    [status for status, _ in responses],
                    [expected_status, expected_status],
                )
                self.assertEqual(responses[0][1], responses[1][1])


if __name__ == "__main__":
    unittest.main()
