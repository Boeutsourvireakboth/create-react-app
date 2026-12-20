# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
# The F&B Restaurant

## Development

Run the website and local menu API together:

```bash
npm run dev
```

- Website: `http://localhost:5173`
- Admin dashboard: `http://localhost:5173/admin`
- API: `http://localhost:3001/api`

## Admin login

- Username: `admin`
- Password: `123`

Change the default credentials with `ADMIN_PASSWORD` and `ADMIN_USERNAME` before exposing the app outside a trusted local environment. The requested password `123` is weak and should only be used for local testing.

Menu items and recent activity are stored in `data/menu.json`. Uploaded images are saved in `public/uploads`.

## Menu organization

Manage food and drink categories separately from the dashboard's **Categories** section. Categories with assigned items cannot be deleted until those items are reassigned. Food items can also have optional special labels; the public menu uses those labels for its highlights and card badges.
