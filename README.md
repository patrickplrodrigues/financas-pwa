# Finanças PWA — Patrick & Sofia

PWA (Progressive Web App) mobile & web em português (`pt-PT`, `€`) que substitui o Google Sheet **Finanças 2026** a partir de **2027** (com histórico completo de **2026** na base de dados para comparações anuais).

## Estado Atual (Em Produção)
- **URL Produção (Vercel):** https://financas-pwa-flame.vercel.app
- **Repositório GitHub (Privado):** https://github.com/patrickplrodrigues/financas-pwa *(deploy automático na Vercel a cada `git push` em `main`)*
- **Projeto Vercel:** `financas-pwa` (`prj_PnKX71IdOZur75EmvZeQNHOzXaWR`, team `porquinhomealheiro`) — sem Vercel SSO Protection (acesso controlado pelo nosso Google Login + RLS).
- **Projeto Supabase:** `financas-app` (`https://qeaibqhcngjhzdrlkgxn.supabase.co`, região `eu-west-1`)
  - **Tabelas ativas:** `public.households`, `public.household_members`, `public.fiscal_years` (`2026` completo + `2027` limpo), `public.household_modules` (`Poupanças mãe` + `Nova Iorque (NY)`).
  - **Segurança:** RLS ativo (`TO authenticated`) via `private.is_household_member`, *trigger* `on_auth_user_created_couple` que associa automaticamente apenas `patrickplrodrigues@gmail.com` (`patrick`) e `sofiaferreiradomingues1@gmail.com` (`sofia`) ao agregado `11111111-1111-4111-8111-111111111111`.
  - **Privacidade:** zero dados financeiros no bundle frontend (`src/data/seedData.json` excluído do build, `.gitignore` e `.vercelignore`).
- **Autenticação:** Google OAuth + Magic Link no Gmail (sem passwords).
- **Sincronização:** Auto-save automático (~1s) + **Supabase Realtime** entre dispositivos.

---

## Comandos Úteis
```bash
npm install
npm run dev          # Desenvolvimento local (http://127.0.0.1:5173)
npx vitest run       # Testes unitários (mathExpr, reconciliação 2026, export Excel)
npm run build        # Typecheck + build PWA (dist/manifest.webmanifest + dist/sw.js)
npx vercel --prod    # Novo deploy de produção na Vercel
```

---

## Próximos Passos / Roadmap (para continuar quando abrires este workspace)
1. **Validar acesso da Sofia no telemóvel:**
   - A Sofia abre https://financas-pwa-flame.vercel.app, faz **Continuar com Google** (`sofiaferreiradomingues1@gmail.com`) e instala no ecrã principal; confirmar que o Realtime sincroniza nos dois sentidos.
2. ~~**Limpeza de base de dados (opcional):**~~ *(Concluído — migração `cleanup_legacy_schema_and_functions` aplicada; 0 avisos de BD no Security Advisor)*
3. **Melhorias de UX / Funcionalidades futuras (escolher o que fizer sentido no dia-a-dia):**
   - ~~**Edição inline de registos existentes**~~ *(Concluído — edição inline com lápis / duplo clique em Mensal, Extras, Particulares, Cofres, Poupança e Viagens).*
   - ~~**Sincronizar a troca Patrick/Sofia**~~ *(Concluído — barra lateral, cabeçalho mobile e ecrã Particulares partilham `state.activeUser`).*
   - ~~**Repositório GitHub + Deploy automático**~~ *(Concluído — `patrickplrodrigues/financas-pwa` privado ligado à Vercel).*
   - ~~**Reconciliação `Atual Ordem`**~~ *(Concluído — bloco dedicado no ecrã Mensal para comparar o saldo real do banco com a poupança calculada pela app).*
   - ~~**Gráfico de evolução de `Extras` por tag/palavra-chave**~~ *(Concluído — gráfico interativo no Resumo com tags sugeridas e filtro por palavra-chave ao longo dos 12 meses).*
   - **Domínio personalizado** na Vercel (opcional).
