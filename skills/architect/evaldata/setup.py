"""Make the frozen architecture source packet writable without changing originals."""
import os
from pathlib import Path
import shutil

shutil.copytree(Path(__file__).parent / 'project', Path(os.environ['HERMES_HOME']) / 'workspace' / 'architecture-project')
