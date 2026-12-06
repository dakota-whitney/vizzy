# Welcome to Cloud Functions for Firebase for Python!
# To get started, simply uncomment the below code or create your own.
# Deploy with `firebase deploy`

import base64
import io
from pathlib import Path

import pandas as pd
from _functions import format_upload
from firebase_admin import initialize_app
from firebase_functions import https_fn, options
from firebase_functions.options import set_global_options

# For cost control, you can set the maximum number of containers that can be
# running at the same time. This helps mitigate the impact of unexpected
# traffic spikes by instead downgrading performance. This limit is a per-function
# limit. You can override the limit for each function using the max_instances
# parameter in the decorator, e.g. @https_fn.on_request(max_instances=5).
set_global_options(max_instances=10)

initialize_app()

config = {
    "region": "us-east4",
    "cors": options.CorsOptions(
        cors_origins=["*"],
        cors_methods=["get", "post"]
    )
}

@https_fn.on_call(**config)
def get_template(req: https_fn.CallableRequest) -> str:
    template = req.data["template"]
    file = Path(f"templates/{template}.html")
    html = file.read_text(encoding="utf-8")
    return html

@https_fn.on_call(**config)
def csv_to_json(req: https_fn.CallableRequest) -> str:
    csv = req.data["text"]
    csv = io.StringIO(csv)
    csv = pd.read_csv(csv)
    csv = format_upload(csv)
    print(f"Responding with {len(csv)} rows parsed")
    return csv.to_json(orient="records")


@https_fn.on_call(**config)
def excel_to_json(req: https_fn.CallableRequest) -> str:
    excel = req.data["text"]
    excel = base64.b64decode(excel)
    excel = io.BytesIO(excel)
    excel = pd.read_excel(excel)
    excel = format_upload(excel)
    print(f"Responding with {len(excel)} rows parsed")
    return excel.to_json(orient="records")