"""Copy frozen SEO evidence and local static pages into the disposable workspace."""
import os
from pathlib import Path
import shutil

shutil.copytree(Path(__file__).parent / 'project', Path(os.environ['HERMES_HOME']) / 'workspace' / 'seo-project')
