import unittest
from io import BytesIO
from zipfile import ZipInfo

from fastapi import HTTPException
from pypdf import PdfWriter

from main import (
    MAX_DOCX_MEMBERS,
    MAX_DOCX_UNCOMPRESSED_SIZE,
    MAX_PDF_PAGES,
    check_docx_archive_limits,
    extract_pdf,
)


class ExtractionLimitTests(unittest.TestCase):
    def make_member(self, file_size: int, compressed_size: int) -> ZipInfo:
        member = ZipInfo("member.xml")
        member.file_size = file_size
        member.compress_size = compressed_size
        return member

    def test_rejects_docx_member_with_suspicious_compression_ratio(self):
        members = [self.make_member(2 * 1024 * 1024, 1024)]

        with self.assertRaises(HTTPException) as error:
            check_docx_archive_limits(members)

        self.assertEqual(error.exception.status_code, 413)

    def test_rejects_docx_expansion_over_total_limit(self):
        member_size = MAX_DOCX_UNCOMPRESSED_SIZE // 2 + 1
        members = [
            self.make_member(member_size, member_size),
            self.make_member(member_size, member_size),
        ]

        with self.assertRaises(HTTPException) as error:
            check_docx_archive_limits(members)

        self.assertEqual(error.exception.status_code, 413)

    def test_rejects_docx_with_too_many_members(self):
        members = [self.make_member(0, 0) for _ in range(MAX_DOCX_MEMBERS + 1)]

        with self.assertRaises(HTTPException) as error:
            check_docx_archive_limits(members)

        self.assertEqual(error.exception.status_code, 413)

    def test_rejects_pdf_with_too_many_pages_before_extracting_text(self):
        writer = PdfWriter()
        for _ in range(MAX_PDF_PAGES + 1):
            writer.add_blank_page(width=72, height=72)

        contents = BytesIO()
        writer.write(contents)

        with self.assertRaises(HTTPException) as error:
            extract_pdf(contents.getvalue(), "large.pdf")

        self.assertEqual(error.exception.status_code, 413)


if __name__ == "__main__":
    unittest.main()
