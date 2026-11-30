"""Canonical G project paths. Old absolute paths are historical evidence only.
Verify frozen bytes first; resolve an individual saved path when reading inputs.
Never recreate the old E directory or rewrite frozen SHA evidence in place.
"""
from pathlib import Path
PROJECT_ROOT=Path(__file__).resolve().parents[2]
DEVELOPMENT_ROOT=PROJECT_ROOT/'开发工作区'
LEGACY_ROOT='E:/工作简历/9月简历/诡镇奇谈过场资源'
def resolve_saved_path(value):
    text=str(value).replace('\\','/')
    prefix=LEGACY_ROOT
    if text.casefold()==prefix.casefold() or text.casefold().startswith(prefix.casefold()+'/'):
        relative=text[len(prefix):].lstrip('/')
        result=(DEVELOPMENT_ROOT/relative).resolve()
        if not result.is_relative_to(DEVELOPMENT_ROOT.resolve()):
            raise ValueError('Saved legacy path escapes project development root')
        return result
    return Path(value)
def rebase_document(value):
    if isinstance(value,dict):return {key:rebase_document(item) for key,item in value.items()}
    if isinstance(value,list):return [rebase_document(item) for item in value]
    if isinstance(value,str):
        text=value.replace('\\','/')
        if text.casefold()==LEGACY_ROOT.casefold() or text.casefold().startswith(LEGACY_ROOT.casefold()+'/'):
            return str(resolve_saved_path(value))
    return value
