---
"@metanoialabs/chatbot": minor
---

`storage.max` caps the PostgreSQL pool size (pg's default is 10). On serverless hosts each copy has its own pool, so an instance could open 10 connections per copy outside the host's database budget.
