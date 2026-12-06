import pandas as pd  # noqa: I001
import re

# Remove extra characters from a formatted number (currency, decimals, etc.)
def to_number(value: int|str) -> int|str:
    if not isinstance(value, str):
        return value
    
    string_num = re.sub(r"[$,\s]", "", value)

    if string_num.isdigit():
        return int(string_num)
    
    try:
        return float(string_num)
    except ValueError:
        return value

# Format function for future functionality
def format_upload(upload: pd.DataFrame) -> pd.DataFrame:
    upload = upload.map(to_number)
    return upload