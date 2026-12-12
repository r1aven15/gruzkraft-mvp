# Security policy

## Reporting a vulnerability

Please report security issues privately to **vsend15@mail.ru**.

Do not open a public GitHub issue for vulnerabilities, leaked credentials,
personal data, or bypasses of document verification.

Include:

- affected page or component;
- reproduction steps;
- impact;
- browser / OS;
- proof of concept, if safe to share.

## Scope

- `index.html`, dashboards, driver and waybill screens;
- `js/*`, `css/*`, `server.js`;
- localStorage data model and demo session;
- future API and EPD integrations.

## Secrets

Never commit:

- API keys, tokens, passwords;
- private keys and certificates;
- `.env` files;
- real personal data of drivers or customers.

Use environment variables or GitHub Secrets. If a secret was exposed, revoke it
first, then rotate it.
