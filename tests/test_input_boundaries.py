
import unittest

from vibrec.inputs import identifier, integer


class InputBoundaryTests(unittest.TestCase):

    def test_valid_identifiers(self):
        for value in ("a", "demo-01", "A_2", "x" * 64):
            with self.subTest(value=value):
                self.assertEqual(identifier(value), value)

    def test_invalid_identifiers(self):
        for value in ("", "x" * 65, "../run", "-run",
                      "_run", "a b", "a/b", None, 1):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    identifier(value)

    def test_integer_accepts_minimum(self):
        for minimum in (0, 1, 64):
            with self.subTest(minimum=minimum):
                self.assertEqual(
                    integer({"size": minimum}, "size", minimum),
                    minimum
                )

    def test_integer_rejects_invalid_values(self):
        for value in (-1, 0, True, False, 1.0, "1", None):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    integer({"size": value}, "size", 1)


if __name__ == "__main__":
    unittest.main()
