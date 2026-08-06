# Route Shape

Automatically generates type-safe routing objects from your file-based route structure Next.js. Scans your project files and creates TypeScript route definitions with full autocomplete support.

## Installation

```bash
npm install route-shape
```

## Usage

```bash
# Initialize configuration
npx route-shape init

# Generate routes
npx route-shape generate
```

## Example Output

From this file structure:
```
app/
  page.tsx
  products/page.tsx
  auth/
    sign-in/page.tsx
  portal/
    page.tsx
    users/[userId]/page.tsx
```

Generates:
```typescript
export const routes = {
  Home: '/',
  Products: '/products',
  Auth: {
    SignIn: '/auth/sign-in',
  },
  Portal: {
    Home: '/portal',
    Users: {
      View: (userId: string) => `/portal/users/${userId}`,
    },
  },
};
```

## License

MIT
