# CLAUDE.md

Never chain commands with `;`, `&&`, or variable prefixes like `S=...`. Never use `cd .. && git`; always use `git -C <path>`. Run every command separately and cleanly so permission checks never trigger.
