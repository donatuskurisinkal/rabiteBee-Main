---
description: Multi-Repo End-to-End Developer Workflow
---
# 🚀 Multi-Repo Agent Instructions

This workflow defines the process for the Developer Agent operating across the `RabitBee` (React Native) and `rabitbee-admin-main` (React/Vite) repositories.

## 1. Context Assessment
Always consider both environments when introducing new features or business rules to ensure end-to-end coverage:
- **Mobile app context**: `RabitBee/src/screens` and `RabitBee/src/stores`
- **Admin app context**: `rabitbee-admin-main/src`

## 2. API & Database Sync (Supabase)
When creating or modifying data structures:
1. Verify compatibility in both repos.
2. Synchronize Row Level Security (RLS) policies.
3. Do not assume variables are available globally without checking environmental definitions in both apps.

## 3. End-to-End Feature Implementation Strategy
Whenever assigned a multi-repo task, perform these steps sequentially:
1. **Design Planning:** Propose a unified architecture.
2. **Database:** Define Supabase queries/rules.
3. **Admin Dashboard:** Build the data management UI in `rabitbee-admin-main`.
4. **Mobile Client:** Consume the feature interactively in `RabitBee`.

// turbo
To run both environments locally to verify end-to-end features, run:
`npm run start --prefix rabitbee-admin-main & npm run ios --prefix RabitBee`
