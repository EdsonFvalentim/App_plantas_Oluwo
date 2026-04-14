# Semente - Conectando Pessoas à Natureza 🌿

Semente é um aplicativo colaborativo projetado para mapear a biodiversidade urbana, focando em plantas medicinais e árvores frutíferas. Utilizando Inteligência Artificial (Gemini API) e Geolocalização, o app permite que usuários identifiquem espécies e compartilhem sua localização com a comunidade.

## 🚀 Funcionalidades

- **Identificação por IA**: Tire uma foto e descubra a espécie, usos medicinais e cuidados.
- **Mapa Colaborativo**: Visualize e navegue até plantas mapeadas por outros "Guardiões".
- **Real-time**: Sincronização instantânea de dados via Firebase Firestore.
- **Mobile-First**: Interface otimizada para uso em smartphones com navegação intuitiva.
- **Autenticação**: Login seguro via Google.

## 🛠️ Tecnologias

- **Frontend**: React + Vite + TypeScript
- **Estilização**: Tailwind CSS v4 + Framer Motion
- **Backend**: Firebase (Auth & Firestore)
- **IA**: Google Gemini API (@google/genai)
- **Ícones**: Lucide React

## 📦 Configuração Local

1. **Clonar o repositório**:
   ```bash
   git clone <url-do-seu-repositorio>
   cd semente
   ```

2. **Instalar dependências**:
   ```bash
   npm install
   ```

3. **Configurar Variáveis de Ambiente**:
   Crie um arquivo `.env` na raiz do projeto e adicione sua chave da API do Gemini:
   ```env
   VITE_GEMINI_API_KEY=sua_chave_aqui
   ```

4. **Firebase**:
   O projeto já contém o arquivo `firebase-applet-config.json`. Se você estiver usando seu próprio projeto Firebase, atualize este arquivo com suas credenciais.

5. **Executar o projeto**:
   ```bash
   npm run dev
   ```

## 🌐 Implantação (Vercel)

Para colocar o projeto online na Vercel:

1. Suba o código para um repositório no **GitHub**.
2. No painel da **Vercel**, clique em "Add New" > "Project".
3. Importe o repositório do GitHub.
4. Em **Environment Variables**, adicione:
   - `VITE_GEMINI_API_KEY`: Sua chave da API do Gemini.
5. Clique em **Deploy**.

## ⚖️ Licença

Este projeto está sob a licença Apache-2.0.

---
Desenvolvido com ❤️ para fortalecer a conexão entre humanos e a terra.
