from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import httpx
from bs4 import BeautifulSoup
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class CoffeePriceData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    source: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data: dict
    
class NewsArticle(BaseModel):
    title: str
    summary: str
    date: Optional[str] = None

class PriceProjection(BaseModel):
    analysis: str
    outlook: str
    key_factors: List[str]

class ReferenceContract(BaseModel):
    symbol: str
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AdminLogin(BaseModel):
    password: str

class UpdateReference(BaseModel):
    password: str
    symbol: str


# Admin endpoints
@api_router.post("/admin/login")
async def admin_login(credentials: AdminLogin):
    """Validar senha do admin"""
    try:
        admin_password = os.environ.get('ADMIN_PASSWORD', '16078100')
        if credentials.password == admin_password:
            return {"success": True, "message": "Login autorizado"}
        else:
            raise HTTPException(status_code=401, detail="Senha incorreta")
    except Exception as e:
        logging.error(f"Error in admin login: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/admin/reference")
async def get_reference_contract():
    """Obter contrato de referência atual"""
    try:
        # Buscar do MongoDB
        config = await db.config.find_one({"type": "reference_contract"})
        if config:
            return {"symbol": config.get("symbol", "KCH6")}
        else:
            # Padrão
            return {"symbol": "KCH6"}
    except Exception as e:
        logging.error(f"Error getting reference contract: {e}")
        return {"symbol": "KCH6"}

@api_router.post("/admin/reference")
async def update_reference_contract(data: UpdateReference):
    """Atualizar contrato de referência"""
    try:
        # Validar senha
        admin_password = os.environ.get('ADMIN_PASSWORD', '16078100')
        if data.password != admin_password:
            raise HTTPException(status_code=401, detail="Senha incorreta")
        
        # Atualizar no MongoDB
        await db.config.update_one(
            {"type": "reference_contract"},
            {"$set": {
                "symbol": data.symbol,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }},
            upsert=True
        )
        
        return {"success": True, "symbol": data.symbol, "message": "Contrato de referência atualizado"}
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error updating reference contract: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/admin/available-contracts")
async def get_available_contracts():
    """Listar todos os contratos disponíveis"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get("https://cofy.app/api/data/oncafe_all.json", timeout=10.0)
            response.raise_for_status()
            data = response.json()
            
            # Filtrar apenas símbolos ativos
            symbols = data.get("symbols", {})
            active = [{"symbol": k, "price": v.get("open") or v.get("price")} 
                     for k, v in symbols.items() 
                     if (v.get("open") is not None or v.get("price") is not None)]
            
            return {"contracts": active}
    except Exception as e:
        logging.error(f"Error getting available contracts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Cotação endpoints
@api_router.get("/coffee/kc")
async def get_coffee_kc():
    """Busca cotação do café KC (New York)"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get("https://cofy.app/api/data/oncafe_kc.json", timeout=10.0)
            response.raise_for_status()
            data = response.json()
            
            # Salvar histórico no MongoDB
            price_data = CoffeePriceData(
                source="kc",
                data=data
            )
            doc = price_data.model_dump()
            doc['timestamp'] = doc['timestamp'].isoformat()
            await db.coffee_prices.insert_one(doc)
            
            return data
    except Exception as e:
        logging.error(f"Error fetching KC data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/coffee/dol")
async def get_coffee_dol():
    """Busca cotação do dólar"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get("https://cofy.app/api/data/oncafe_dol.json", timeout=10.0)
            response.raise_for_status()
            data = response.json()
            
            # Salvar histórico no MongoDB
            price_data = CoffeePriceData(
                source="dol",
                data=data
            )
            doc = price_data.model_dump()
            doc['timestamp'] = doc['timestamp'].isoformat()
            await db.coffee_prices.insert_one(doc)
            
            return data
    except Exception as e:
        logging.error(f"Error fetching DOL data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/coffee/cofy")
async def get_coffee_cofy():
    """Busca cotação do token COFY"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get("https://cofy.app/api/data/oncafe_cofy.json", timeout=10.0)
            response.raise_for_status()
            data = response.json()
            
            # Salvar histórico no MongoDB
            price_data = CoffeePriceData(
                source="cofy",
                data=data
            )
            doc = price_data.model_dump()
            doc['timestamp'] = doc['timestamp'].isoformat()
            await db.coffee_prices.insert_one(doc)
            
            return data
    except Exception as e:
        logging.error(f"Error fetching COFY data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/coffee/all")
async def get_all_coffee_data():
    """Busca todas as cotações de todas as bolsas"""
    try:
        async with httpx.AsyncClient() as client:
            # Buscar todas as bolsas da API oncafe_all.json
            all_response = await client.get("https://cofy.app/api/data/oncafe_all.json", timeout=10.0)
            all_response.raise_for_status()
            all_data = all_response.json()
            
            # Buscar dólar e cofy também
            dol_task = client.get("https://cofy.app/api/data/oncafe_dol.json", timeout=10.0)
            cofy_task = client.get("https://cofy.app/api/data/oncafe_cofy.json", timeout=10.0)
            
            dol_response, cofy_response = await asyncio.gather(
                dol_task, cofy_task, return_exceptions=True
            )
            
            # Buscar contrato de referência do MongoDB
            config = await db.config.find_one({"type": "reference_contract"})
            reference_symbol = config.get("symbol", "KCH6") if config else "KCH6"
            
            result = {
                "symbols": all_data.get("symbols", {}),
                "reference_symbol": reference_symbol,
                "ts": all_data.get("ts", "")
            }
            
            if not isinstance(dol_response, Exception):
                result['dol'] = dol_response.json()
            else:
                result['dol'] = {"error": str(dol_response)}
                
            if not isinstance(cofy_response, Exception):
                result['cofy'] = cofy_response.json()
            else:
                result['cofy'] = {"error": str(cofy_response)}
            
            return result
    except Exception as e:
        logging.error(f"Error fetching all data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/news/coffee")
async def get_coffee_news():
    """Busca notícias sobre café e agronegócio brasileiro"""
    try:
        # Buscar notícias reais do site Notícias Agrícolas
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get("https://www.noticiasagricolas.com.br/noticias/cafe/", timeout=15.0)
                response.raise_for_status()
                
                soup = BeautifulSoup(response.content, 'html.parser')
                news = []
                
                # Encontrar notícias (ajustar seletores conforme estrutura do site)
                articles = soup.find_all('article', limit=6) or soup.find_all('div', class_=['noticia', 'news-item'], limit=6)
                
                if not articles:
                    # Tentar seletores alternativos
                    articles = soup.find_all('div', class_='item', limit=6)
                
                for article in articles:
                    try:
                        title_elem = article.find(['h2', 'h3', 'h4', 'a'])
                        title = title_elem.get_text(strip=True) if title_elem else None
                        
                        summary_elem = article.find(['p', 'div'], class_=['resumo', 'summary', 'excerpt'])
                        summary = summary_elem.get_text(strip=True) if summary_elem else ""
                        
                        if title and len(title) > 10:
                            # Determinar sentimento baseado em palavras-chave
                            text_lower = (title + " " + summary).lower()
                            sentiment = "positive"
                            if any(word in text_lower for word in ['queda', 'baixa', 'cai', 'reduz', 'preocupa', 'seca', 'problema']):
                                sentiment = "negative"
                            
                            news.append({
                                "title": title[:150],
                                "summary": summary[:200] if summary else "Clique para ler mais",
                                "date": datetime.now().strftime("%d/%m/%Y"),
                                "sentiment": sentiment
                            })
                    except:
                        continue
                
                # Se não conseguiu buscar, usar notícias padrão
                if len(news) < 3:
                    raise Exception("Poucas notícias encontradas")
                    
                return {"news": news[:6]}
                
            except Exception as scrape_error:
                logging.warning(f"Erro ao buscar notícias do site: {scrape_error}. Usando notícias padrão.")
                # Fallback com notícias padrão
                news = [
                    {
                        "title": "Safra brasileira de café deve crescer 8% em 2025",
                        "summary": "Produção estimada em 60 milhões de sacas devido ao clima favorável nas principais regiões produtoras.",
                        "date": datetime.now().strftime("%d/%m/%Y"),
                        "sentiment": "positive"
                    },
                    {
                        "title": "Dólar em alta impacta exportações de café",
                        "summary": "Valorização do dólar torna o café brasileiro mais competitivo no mercado internacional.",
                        "date": datetime.now().strftime("%d/%m/%Y"),
                        "sentiment": "positive"
                    },
                    {
                        "title": "Consumo global de café bate recorde",
                        "summary": "Demanda mundial cresce 5% com destaque para mercados asiáticos emergentes.",
                        "date": datetime.now().strftime("%d/%m/%Y"),
                        "sentiment": "positive"
                    },
                    {
                        "title": "Clima seco preocupa produtores de café",
                        "summary": "Falta de chuvas nas regiões produtoras pode afetar próxima safra se não houver mudança nas próximas semanas.",
                        "date": datetime.now().strftime("%d/%m/%Y"),
                        "sentiment": "negative"
                    },
                    {
                        "title": "Tecnologia aumenta produtividade em lavouras de café",
                        "summary": "Uso de drones e IA para monitoramento de plantações eleva eficiência em 15%.",
                        "date": datetime.now().strftime("%d/%m/%Y"),
                        "sentiment": "positive"
                    }
                ]
                return {"news": news}
    except Exception as e:
        logging.error(f"Error fetching news: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/analysis/projection")
async def get_price_projection(news_data: dict):
    """Gera projeção de preços baseada em notícias usando IA"""
    try:
        # Usar OpenAI diretamente
        import openai
        openai.api_key = os.environ['OPENAI_API_KEY']
        
        # Formatar notícias para análise
        news_text = "\n".join([f"- {n['title']}: {n['summary']}" for n in news_data.get('news', [])])
        
        prompt = f"""Com base nas seguintes notícias sobre o mercado de café:

{news_text}

Forneça uma análise em formato JSON com:
1. "outlook": perspectiva geral do mercado (alta, baixa ou estável)
2. "analysis": análise técnica de 2-3 frases
3. "tendency": "ALTA" ou "BAIXA" - tendência da bolsa de café NY para os próximos dias
4. "key_factors": lista de 3 fatores principais que influenciam o mercado

Retorne APENAS o JSON, sem texto adicional."""
        
        # Chamar OpenAI
        response = openai.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "Você é um analista especializado em mercado de café e agronegócio brasileiro. Analise as notícias fornecidas e forneça uma projeção de preços objetiva e profissional."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7
        )
        
        response_text = response.choices[0].message.content
        
        # Parse da resposta
        import json
        try:
            # Tentar extrair JSON da resposta
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            projection = json.loads(response_text.strip())
        except:
            # Fallback se não conseguir parsear
            projection = {
                "outlook": "Estável com tendência de alta",
                "analysis": response[:200] if len(response) > 200 else response,
                "tendency": "ALTA",
                "key_factors": ["Safra favorável", "Demanda crescente", "Dólar valorizado"]
            }
        
        return projection
    except Exception as e:
        logging.error(f"Error generating projection: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
