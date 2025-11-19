# 📦 INSTRUÇÕES DE DEPLOY - Terminal Trader

## 🌐 Deploy em www.cofy.app/terminal/

### ✅ Ajustes já implementados:

1. **React Router com basename dinâmico**
   - Desenvolvimento: basename=""
   - Produção: basename="/terminal"

2. **Links internos corrigidos**
   - Todos usam `process.env.PUBLIC_URL`
   - /admin → /terminal/admin (automático)

3. **Configuração de build**
   - package.json: `"homepage": "."`
   - .env.production criado

### 🚀 Como fazer o deploy:

#### 1. Build do Frontend
```bash
cd /app/frontend
yarn build
```
Isso irá gerar a pasta `build/` com os arquivos estáticos.

#### 2. Configurar Backend em Produção

No servidor de produção, configure o `.env` do backend:
```env
MONGO_URL=mongodb://seu-mongo-url
DB_NAME=terminal_trader_prod
CORS_ORIGINS=https://www.cofy.app
OPENAI_API_KEY=sk-proj-_VObws7BD0mbgy...
ADMIN_PASSWORD=16078100
```

#### 3. Estrutura no servidor (www.cofy.app)

```
/var/www/cofy.app/
├── terminal/                 # Conteúdo da pasta build/
│   ├── index.html
│   ├── static/
│   │   ├── css/
│   │   ├── js/
│   │   └── media/
│   └── admin/               # Rota do React Router
│
└── api/                     # Backend FastAPI
    └── (seus arquivos Python)
```

#### 4. Configuração Nginx (exemplo)

```nginx
server {
    server_name www.cofy.app cofy.app;
    
    # Frontend - Terminal Trader
    location /terminal {
        alias /var/www/cofy.app/terminal;
        try_files $uri $uri/ /terminal/index.html;
    }
    
    # Backend API
    location /api {
        proxy_pass http://localhost:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # Outros paths do site principal
    location / {
        # seu site principal
    }
}
```

#### 5. Iniciar Backend

```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001
```

Ou use supervisor/systemd para manter rodando.

### 🔧 Configurações de Produção

#### Frontend (.env.production já criado)
```env
PUBLIC_URL=/terminal
REACT_APP_BACKEND_URL=https://www.cofy.app
GENERATE_SOURCEMAP=false
```

#### Backend (.env em produção)
```env
MONGO_URL=mongodb://localhost:27017  # ou MongoDB Atlas
DB_NAME=terminal_trader_prod
CORS_ORIGINS=https://www.cofy.app,https://www.cofy.app
OPENAI_API_KEY=sua_chave
ADMIN_PASSWORD=16078100
```

### ✅ Checklist Pré-Deploy

- [ ] Build do frontend gerado (`yarn build`)
- [ ] Arquivos copiados para `/var/www/cofy.app/terminal/`
- [ ] Nginx configurado com proxy para /api
- [ ] Backend rodando na porta 8001
- [ ] MongoDB configurado e acessível
- [ ] Variáveis de ambiente configuradas
- [ ] CORS permite o domínio www.cofy.app
- [ ] Teste: www.cofy.app/terminal/
- [ ] Teste: www.cofy.app/terminal/admin
- [ ] Teste: www.cofy.app/api/coffee/all

### 🧪 Testar em Produção

1. Acesse: https://www.cofy.app/terminal/
2. Verifique se os cards carregam
3. Verifique atualização em tempo real (1s)
4. Teste o admin: https://www.cofy.app/terminal/admin
5. Teste login admin (senha: 16078100)
6. Teste mudança de contrato de referência

### 🐛 Troubleshooting

**Problema: Página em branco**
- Verifique console do navegador
- Confirme que PUBLIC_URL=/terminal está correto
- Verifique se Nginx tem try_files correto

**Problema: API não funciona**
- Verifique se backend está rodando (curl localhost:8001/api/coffee/all)
- Verifique CORS no backend
- Verifique proxy do Nginx

**Problema: Admin não funciona**
- Verifique se MongoDB está acessível
- Verifique senha no .env
- Verifique rota /terminal/admin no Nginx

### 📝 Notas Importantes

1. **As URLs já estão corretas** - O código usa `process.env.PUBLIC_URL` automaticamente
2. **Build otimizado** - Sourcemaps desabilitados em produção
3. **CORS configurado** - Backend aceita requisições do domínio principal
4. **Rotas funcionam** - React Router configurado com basename correto
5. **Admin protegido** - Senha necessária para acessar painel

### 🎯 Resultado Final

Após o deploy, você terá:
- ✅ Terminal acessível em: www.cofy.app/terminal/
- ✅ Admin acessível em: www.cofy.app/terminal/admin
- ✅ API em: www.cofy.app/api/
- ✅ Atualização em tempo real (1 segundo)
- ✅ Sistema admin funcional
- ✅ Todas as features 3D funcionando

**O código está 100% pronto para deploy! Não precisa de ajustes adicionais.** 🚀
