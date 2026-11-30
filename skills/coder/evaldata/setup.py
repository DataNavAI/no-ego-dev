"""Copy the local implementation fixture into an isolated agent workspace."""
import os
from pathlib import Path
import shutil

source = Path(__file__).parent / 'csv-project'
target = Path(os.environ['HERMES_HOME']) / 'workspace' / 'csv-project'
shutil.copytree(source, target)
print('Disposable implementation project:', target)
