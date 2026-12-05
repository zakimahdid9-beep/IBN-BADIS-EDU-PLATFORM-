# React + TypeScript + Vite

Jil Ibn Badis | Educational Platform

<div align="center">A Digital Learning Platform for Students and Teachers

Developed to organize educational resources and make learning more accessible.

</div>---

About the Project

Jil Ibn Badis is an educational platform designed to provide students with organized learning resources and educational content across different academic levels.

The project aims to create a structured digital learning environment connecting students, educational materials, and teaching resources.

Main Features

- Educational content organization
- Academic levels and subjects
- Learning resources and materials
- Student-oriented learning interface
- Backend infrastructure and testing

Technology Stack

- React
- TypeScript
- JavaScript
- Vite
- CSS

Project Structure

- "src/" – Main application source code
- "public/" – Public assets
- "server/" – Server-side files
- "android/" – Android-related files
- "uploads/" – Educational materials

Development Status

The main platform is available in this repository.

The new Teacher Dashboard is currently under development and will be integrated into a future update.

Future Plans

- Complete the Teacher Dashboard
- Improve student and teacher interaction
- Expand educational resources
- Improve platform performance and accessibility

---

<div align="center">JIL IBN BADIS

Learning • Knowledge • Innovation

</div>.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
