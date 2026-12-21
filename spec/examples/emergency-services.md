# I still volunteer. I stopped taking ambulance shifts years ago.

This fictional OCF v0.3 modeling example shows how one nurse groups work that spans several organizations.

## Where we disagreed

> **Assistant** — I put your time as a volunteer firefighter and your current search and rescue work together under emergency services.
>
> **Nurse** — I was an EMT at the fire company. I never fought fires. Riding the ambulance is what got me interested in nursing. Riding the ambulance is how I met the people I volunteer with on search and rescue. These days I coordinate supplies for the search teams.
>
> I still have my EMT certification, but it’s inactive. I’m back at the fire company, this time on the board. I think of that as a separate part of my life.

## What we kept

The nurse counts the ambulance years in two stories. The fragment below records that service once. Two private talking points refer back to it. The board appointment stands on its own.

```json
{
  "service": [
    {
      "id": "ambulance", "organization": "Town Volunteer Fire Company",
      "kind": "volunteer", "role": "EMT",
      "dateRange": { "start": { "year": 2009 }, "end": { "year": 2015 } }
    },
    {
      "id": "search", "organization": "County Search and Rescue",
      "kind": "volunteer", "role": "Supply coordinator",
      "dateRange": { "start": { "year": 2017 }, "end": { "present": true } }
    }
  ],
  "experience": [
    {
      "name": "Community Hospital", "kind": "employment",
      "positions": [{
        "id": "nursing", "title": "Registered Nurse",
        "dateRange": { "start": { "year": 2015 }, "end": { "present": true } }
      }]
    }
  ],
  "certifications": [
    { "id": "emt-cert", "name": "Emergency Medical Technician" }
  ],
  "governance": [
    {
      "id": "board", "organization": "Town Volunteer Fire Company",
      "role": "board-director", "compensated": false,
      "dateRange": { "start": { "year": 2022 }, "end": { "present": true } }
    }
  ],
  "talkingPoints": [
    {
      "label": "How I came to nursing", "visibility": "private",
      "statement": "Riding the ambulance is what got me interested in nursing.",
      "supportingItemIds": ["ambulance", "nursing"]
    },
    {
      "label": "How I got involved in search and rescue", "visibility": "private",
      "statement": "Riding the ambulance is how I met the people I volunteer with on search and rescue. These days I coordinate supplies for the search teams.",
      "supportingItemIds": ["ambulance", "search"]
    },
    {
      "label": "EMT certification", "visibility": "private",
      "statement": "I still have my EMT certification, but it’s inactive.",
      "supportingItemIds": ["emt-cert"]
    },
    {
      "label": "What I do at the fire company today", "visibility": "private",
      "statement": "I’m back at the fire company, this time on the board. I think of that as a separate part of my life.",
      "supportingItemIds": ["board"]
    }
  ]
}
```

## What still takes an explanation

The nurse sees a connection between two volunteer roles at different organizations and draws a distinction between two roles at the same fire company. Someone grouping entries by organization alone would miss both choices.

OCF v0.3 has no `inactive` value for a certification’s `status`. We left that field out and kept the nurse’s explanation. A tool that sees only the credential cannot tell its current status. Neither the credential nor the board appointment establishes current EMT practice.

[What did OCF miss about your career?](../when-ocf-doesnt-fit.md)
