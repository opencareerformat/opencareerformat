# I ran the department. My firm sent the invoices.

This fictional modeling example shows why a consultant chose to record two overlapping client engagements differently in OCF v0.3.

## Where we disagreed

> **Assistant** — I put both engagements under your consulting firm as client projects. That keeps the work together and shows how you served two clients at once.
>
> **Consultant** — That works for Client A. They hired me to review their purchasing process. I gave them my recommendations and went home.
>
> At Client B, I was the one who had to decide whether to approve a purchase. Their department reported to me for a year. If you list that as another project, someone looking for departments I've run will miss it.

## What we kept

The consultant kept the purchasing review under the firm and gave the interim appointment its own entry. Both clients paid the firm. Only one put the consultant in charge of a department.

This fragment shows the `experience` section of an OCF. The dates overlap deliberately.

```json
{
  "experience": [
    {
      "id": "practice",
      "name": "Consulting Firm",
      "kind": "self-employment",
      "positions": [
        {
          "title": "Owner",
          "dateRange": { "start": { "year": 2015 }, "end": { "year": 2025 } },
          "projects": [
            {
              "name": "Purchasing review",
              "client": "Client A",
              "dateRange": { "start": { "year": 2021, "month": 3 }, "end": { "year": 2021, "month": 5 } }
            }
          ]
        }
      ]
    },
    {
      "id": "interim-appointment",
      "name": "Client B",
      "kind": "consulting",
      "description": "I took this appointment through Consulting Firm, which billed Client B.",
      "positions": [
        {
          "title": "Interim Head of Operations",
          "employmentType": "contract",
          "dateRange": { "start": { "year": 2021, "month": 1 }, "end": { "year": 2021, "month": 12 } },
          "summary": "The department reported to me. I approved purchases."
        }
      ]
    }
  ]
}
```

## What still takes an explanation

Someone reading the entry can see who billed Client B. A tool listing all work contracted through the firm would have to read the description to find that connection. The two experience IDs identify the entries individually. They don't link them.

Another consultant might prefer to list the interim role as a position under the firm and use `placedAt` to name Client B. Here the consultant wanted someone scanning the list of organizations to see the appointment directly.

[What did OCF miss about your career?](../when-ocf-doesnt-fit.md)
