import unittest

from exporter import encode_row


class ExportTests(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(encode_row(["name", "date"]), "name,date\n")

    def test_csv_quotes_commas_newlines(self):
        self.assertEqual(
            encode_row(["A,B", 'say "hi"', "two\nlines"]),
            '"A,B","say ""hi""","two\nlines"\n',
        )

    def test_empty_and_none(self):
        self.assertEqual(encode_row([None, "", 0]), ",,0\n")
