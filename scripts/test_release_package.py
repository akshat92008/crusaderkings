"""Negative controls on the actual packaged game. Run after build:preview."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from zipfile import ZipFile
from check_release_package import CONFIG, PLAYTEST, ROOT, validate


class PlaytestTest(TestCase):
    def test_archive(self):
        self.assertGreater(validate(PLAYTEST, ROOT/'dist/desktop-app'), 0)

    def test_missing(self):
        with TemporaryDirectory() as folder, self.assertRaises(FileNotFoundError):
            validate(Path(folder)/'missing.zip', ROOT/'dist/desktop-app')

    def test_missing_or_modified_module(self):
        target = CONFIG['folder'] + '/www/src/main.js'
        with TemporaryDirectory() as folder, ZipFile(PLAYTEST) as original:
            for replacement in (None, b'// stub'):
                with self.subTest(replacement=replacement):
                    broken = Path(folder)/'broken.zip'
                    with ZipFile(broken,'w') as output:
                        for name in original.namelist():
                            if name != target:
                                output.writestr(name, original.read(name))
                            elif replacement:
                                output.writestr(name, replacement)
                    with self.assertRaisesRegex(ValueError, 'main.js'):
                        validate(broken,ROOT/'dist/desktop-app')


if __name__ == '__main__':
    main()
