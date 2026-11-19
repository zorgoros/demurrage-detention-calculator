# Persian / Farsi Language and RTL (Right-to-Left) Strict Rules

Whenever Persian (Farsi) or any Right-to-Left (RTL) language is used in responses, UI, or artifacts:

1. **Chat Responses Direction & Alignment**:
   - In any chat response containing Persian text, wrap the Persian content in `<div dir="rtl" style="text-align: right; direction: rtl; font-family: Tahoma, Vazirmatn, system-ui, sans-serif;">` with empty lines around it so markdown renders properly while being strictly Right-to-Left and right-aligned.
   - Do NOT allow Persian sentences to start on the left side of the screen or get scrambled by LTR default styling.
   - Prevent BiDi scrambling: when English terms, numbers, or technical keywords appear in Persian text, isolate them cleanly (e.g. using backticks or inline spans) so punctuation, parentheses, and order of words are never inverted.

2. **UI & Web Applications**:
   - Every generated HTML/Web UI, prototype, component, or visual interface that contains Persian text MUST have `dir="rtl"` and `lang="fa"` set on the `<html>` or root container element.
   - Ensure `direction: rtl; text-align: right;` across all typography and layout containers.
   - Use Persian-friendly fonts (such as `Vazirmatn`, `IRANSans`, `Tahoma`, `system-ui`).
   - Mirror layout structures appropriately: sidebars on the right, icons and navigation aligned for RTL readers.

3. **Artifacts & Reports**:
   - All generated reports, summaries, or document artifacts in Persian must be styled with `dir="rtl"` and right alignment.
