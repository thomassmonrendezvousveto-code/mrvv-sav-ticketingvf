# 🐾 SAV Ticketing — MonRendezVousVeto

Interface de gestion des tickets support SAV pour les cliniques vétérinaires partenaires de [MonRendezVousVeto](https://monrendezvousveto.fr).

## ✨ Fonctionnalités

- **Tableau de bord** — KPIs en temps réel (ouverts, en cours, en attente, résolus)
- **Mes tickets** — Vue filtrée sur les tickets assignés à l'agent connecté
- **Vue par clinique** — Historique complet des tickets d'une clinique partenaire
- **Détail ticket** — Historique des messages, changement de statut/priorité, assignation
- **Réponses** — Mode client ou note interne (Ctrl+Entrée pour envoyer)
- **Création de ticket** — Modal avec clinique, priorité, tags, assignation et premier message
- **Recherche & filtres** — Par statut, texte libre (ID, titre, clinique, tags)

## 🚀 Démarrage rapide

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement
npm run dev

# Build de production
npm run build
```

## 🗂️ Structure

```
src/
  App.jsx        # Composant principal + tous les sous-composants
  main.jsx       # Point d'entrée React
index.html       # HTML de base (polices Google Fonts)
vite.config.js   # Configuration Vite
package.json
```

## 🔌 Intégration API (prochaines étapes)

Le prototype utilise des données en mémoire (`SEED_CLINICS`, `SEED_TICKETS`). Pour brancher votre backend :

| Action | Endpoint suggéré |
|--------|-----------------|
| Lister les cliniques | `GET /api/clinics` |
| Lister les tickets | `GET /api/tickets?status=&assignee=&clinic=` |
| Créer un ticket | `POST /api/tickets` |
| Mettre à jour statut/priorité | `PATCH /api/tickets/:id` |
| Ajouter un message | `POST /api/tickets/:id/messages` |
| Assigner un ticket | `PATCH /api/tickets/:id/assignee` |

Remplacez les `useState(SEED_*)` par des appels `useEffect` + `fetch` (ou [SWR](https://swr.vercel.app/) / [TanStack Query](https://tanstack.com/query)).

## 🛠️ Stack

- **React 18** — UI
- **Vite 5** — Build tool
- **Zéro dépendance UI** — Styles inline, pas de Tailwind ni shadcn (facilement remplaçable)
- **Google Fonts** — DM Serif Display + DM Sans

## 📋 TODO

- [ ] Authentification (rôles Admin / Support / Clinique)
- [ ] Pièces jointes sur les messages
- [ ] Notifications temps réel (WebSocket / SSE)
- [ ] SLA : délais, alertes, escalade automatique
- [ ] Export CSV des tickets
- [ ] Mode sombre

## 📄 Licence

MIT
