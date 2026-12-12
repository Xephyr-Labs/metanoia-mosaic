---
"@metanoialabs/chatbot": minor
---

Oversized tool results keep the JSON items or text lines that best match the user's message (BM25 keyword ranking), instead of only the head, so an answer past the cut-off is no longer lost. Tool calls in one round split the tool reserve, and a result that must be trimmed gets half its share while more calls could follow, so a large result can no longer leave later calls with nothing. Results that fit are still kept whole. When a result is trimmed, the model can call a built-in `search_tool_output` tool (twice per turn) to look up what was cut; the full output is kept in memory for that turn only.
