import unittest
from io import BytesIO
from unittest.mock import patch

from docx import Document
from fastapi import HTTPException

from main import MAX_EXTRACTED_TEXT_CHARS, extract_docx, sanitize_filename


def make_docx(document: Document) -> bytes:
    output = BytesIO()
    document.save(output)
    return output.getvalue()


class DocxTextAndFilenameTests(unittest.TestCase):
    def assert_docx_text_limit(self, document: Document):
        with patch("main.MAX_DOCX_MEMBER_RATIO", 100_000):
            with self.assertRaises(HTTPException) as error:
                extract_docx(make_docx(document), "large.docx")

        self.assertEqual(error.exception.status_code, 413)

    def test_docx_text_limit_accumulates_across_paragraphs(self):
        document = Document()
        document.add_paragraph("a" * (MAX_EXTRACTED_TEXT_CHARS // 2))
        document.add_paragraph("b" * (MAX_EXTRACTED_TEXT_CHARS // 2 + 1))

        self.assert_docx_text_limit(document)

    def test_docx_text_limit_accumulates_across_table_cells(self):
        document = Document()
        table = document.add_table(rows=1, cols=2)
        table.cell(0, 0).text = "a" * (MAX_EXTRACTED_TEXT_CHARS // 2)
        table.cell(0, 1).text = "b" * (MAX_EXTRACTED_TEXT_CHARS // 2)

        self.assert_docx_text_limit(document)

    def test_empty_sanitized_filename_gets_type_specific_fallback(self):
        self.assertEqual(sanitize_filename("\x00/ ", "pdf"), "document.pdf")

    def test_long_filename_is_limited_including_its_extension(self):
        filename = sanitize_filename("a" * 300 + ".docx", "docx")

        self.assertEqual(len(filename), 255)
        self.assertTrue(filename.endswith(".docx"))

    def test_filename_is_reduced_to_a_basename(self):
        self.assertEqual(
            sanitize_filename(r"C:\private\contract.pdf", "pdf"),
            "contract.pdf",
        )


if __name__ == "__main__":
    unittest.main()
