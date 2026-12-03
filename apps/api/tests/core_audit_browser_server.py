"""Isolated QA only: actual API/JWT/SQL, explicitly canned extraction responses.

These three responses test downstream grounding and UI, NOT model quality.
Never use this server as an application deployment entry point.
"""

import json
import os

import stage13_browser_server as previous
import uvicorn

CASES = {
    "Асқарға 5000 теңгеге саттым, 2000 берді": ("Асқар", 500000, 200000, "5000", "2000 берді"),
    "Асан взял товар на 7000, оплатил 3000": ("Асан", 700000, 300000, "7000", "оплатил 3000"),
    "Маратқа 4500-ге бердім, 1500 оплатил": ("Марат", 450000, 150000, "4500", "1500 оплатил"),
}


def candidate(api, web):
    app = previous.candidate(api, web)
    original = app.state.ai

    class OfflineAudit:
        max_attempts = 1
        calls = 0

        async def generate(self, **kwargs):
            self.calls += 1
            text = kwargs.get("text")
            if text not in CASES:
                return await original.generate(**kwargs)
            customer, total, received, total_evidence, payment_evidence = CASES[text]
            return json.dumps(
                dict(
                    transcript=text,
                    kind="sale",
                    customer_query=customer,
                    description="OFFLINE QA товар",
                    total_minor=total,
                    received_minor=received,
                    amount_minor=None,
                    payment_status="partial",
                    total_evidence=total_evidence,
                    payment_evidence=payment_evidence,
                    amount_evidence=None,
                    uncertain_fields=[],
                ),
                ensure_ascii=False,
            )

    app.state.ai = OfflineAudit()
    return app


if __name__ == "__main__":
    api = int(os.environ.get("QA_STAGING_API_PORT", "8333"))
    web = int(os.environ.get("QA_STAGING_WEB_PORT", "4313"))
    uvicorn.run(candidate(api, web), host="127.0.0.1", port=api, access_log=False)
