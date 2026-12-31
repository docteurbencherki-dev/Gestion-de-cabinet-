# AI Development Guidelines & Developer Instructions

## Primary Directive for UI Languages

- **Default Language for New Features**: All new user interfaces, pages, modals, fields, buttons, and settings must be programmed and styled **exclusively in French**.
- **No Automatic Arabic Translations**: Do NOT generate optional or conditional language structures for Arabic translation (e.g., checks like `lang === 'ar' ? '...' : '...'`) for new properties, blocks, or buttons, unless the user explicitly requests it in the prompt.
- **Maintain Existing Arabic Code**: Do NOT delete or break existing Arabic code or translation blocks that are already functioning in the project, but do not expand or replicate them for new elements. Only build new things in French.

## Directives d'ingénierie (IA)

- **Langue de développement**: Français uniquement pour les nouveaux composants.
- **Pas de traduction spontanée**: Ne pas ajouter d'arabe pour les nouveaux champs de saisie ou libellés.
