# Future work: payment-behaviour forecast (NOT implemented)

Idea: estimate, per customer, how likely a debt is to be repaid within N days and when to remind.

Why it is not built: it needs months of real repayment history per shop and an owner's consent
([research-consent.md](research-consent.md)); today the demo and QA data are synthetic and would
only teach the model our own generator. The "What to do today" list uses fixed, explainable
rules instead (debt older than 14 days, largest debt, day summary).

Possible later steps: (1) collect consented, anonymised repayment delays; (2) baseline first —
"median delay of this customer" — and only then a model; (3) show the reason with every score;
(4) never block a sale by a score; (5) measure on real held-out shops before showing any
percentage.
