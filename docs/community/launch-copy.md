# Community launch copy

Prepared copy for the Thymer community plugin directory and Discord. The directory page asks authors to email a public plugin link to `team@thymer.com`; this file is a draft and has not been sent.

## Plugin directory submission

**To:** team@thymer.com

**Subject:** Community plugin directory submission — four Thymer plugins

Hello Thymer team,

Could you add these public Global Plugins to the community plugin directory?

- **Equation** — inline and block LaTeX with KaTeX rendering, a live editor, autocomplete, and custom macros. Suggested categories: Editor, Productivity. Install: <https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation>
- **Habit Tracker** — journal-based habits, activities, memories, streaks, and reports. Suggested categories: Journal, Productivity. Install: <https://github.com/dreisss/thymer-plugins/tree/main/plugins/habit-tracker>
- **Property Manager** — manage shared collection properties and Choice options, templates, field order, and defaults. Suggested categories: Collections, Productivity. Install: <https://github.com/dreisss/thymer-plugins/tree/main/plugins/property-manager>
- **Mobile Search Button** — a theme-matched mobile Search button that hides under the sidebar and returns after Search closes. Suggested categories: Search, Interface. Install: <https://github.com/dreisss/thymer-plugins/tree/main/plugins/mobile-search-button>

Each link points to a public GitHub folder with a `thymer-plugin.json` manifest, installable bundle, and user guide. The manifest includes the plugin name, version, author, description, and homepage.

Thanks,

dreisss

## Discord announcement — English

I published four small Thymer plugins that you can install from a GitHub link:

- **Equation** — inline/block LaTeX, live editing, autocomplete, and custom macros.
- **Habit Tracker** — Journal habits, daily activities, memories, streaks, and reports.
- **Property Manager** — shared collection properties, Choice options, templates, ordering, and defaults.
- **Mobile Search Button** — a floating mobile Search button that hides under the sidebar and comes back when Search closes.

Each plugin has its own README with installation and setup details: <https://github.com/dreisss/thymer-plugins>

Equation loads KaTeX from a CDN. The other three Global Plugins do not send workspace data to external services. Feedback and bug reports are welcome in this thread.

## Discord announcement — Português

Publiquei quatro plugins pequenos para o Thymer, instaláveis por um link do GitHub:

- **Equation** — LaTeX inline e em bloco, editor ao vivo, autocomplete e macros personalizadas.
- **Habit Tracker** — hábitos, atividades, memórias, sequências e relatórios nas páginas do Journal.
- **Property Manager** — propriedades compartilhadas, opções Choice, modelos, ordenação e valores padrão.
- **Mobile Search Button** — botão flutuante de busca no celular, oculto com o sidebar aberto e restaurado ao fechar a busca.

Cada plugin tem um README próprio com instalação e detalhes: <https://github.com/dreisss/thymer-plugins>

O Equation carrega o KaTeX de um CDN. Os outros três plugins globais não enviam dados do workspace para serviços externos. Sugestões e relatos de bugs são bem-vindos.

## Publishing checklist

- Publish the manifest and `dist/plugin.js` together from the public repository.
- Keep each manifest's `id`, `type`, and GitHub folder URL stable across future releases.
- Increase the manifest version whenever a published plugin/configuration release changes.
- Include the plugin README when submitting or sharing each link.
- Keep Videos and the collection snippets out of this public Global Plugin submission until they are adapted to remove workspace-specific collection identifiers and assumptions.
