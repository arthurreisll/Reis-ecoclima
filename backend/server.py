import json
import urllib.parse
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os


def get_weather(latitude, longitude):
    params = urllib.parse.urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,relative_humidity_2m,rain,weather_code,wind_speed_10m",
        "hourly": "precipitation_probability",
        "timezone": "America/Sao_Paulo",
        "forecast_days": "1",
    })
    url = f"https://api.open-meteo.com/v1/forecast?{params}"
    request = urllib.request.Request(url, headers={"User-Agent": "Reis-Nature-Educational-Project"})
    with urllib.request.urlopen(request, timeout=12) as response:
        raw = json.loads(response.read().decode("utf-8"))

    probability = 0
    hourly = raw.get("hourly", {}).get("precipitation_probability", [])
    if hourly:
        probability = hourly[0]
    current = raw["current"]
    return {
        "temperature": current["temperature_2m"],
        "humidity": current["relative_humidity_2m"],
        "rain": current["rain"],
        "weatherCode": current["weather_code"],
        "windSpeed": current["wind_speed_10m"],
        "probability": probability,
    }


def summarize_weather(data, location):
    if data["rain"] > 0:
        return f"Há chuva registrada em {location}. Atenção a drenagens e áreas sujeitas a alagamento."
    if data["windSpeed"] > 25:
        return f"Vento elevado em {location}. Verifique áreas expostas e equipamentos eólicos."
    return f"As condições em {location} estão estáveis no momento. Consulte sempre alertas oficiais."


def get_recent_news():
    query = urllib.parse.quote("Amazônia clima queimadas Amazônia incêndios")
    url = f"https://news.google.com/rss/search?q={query}&hl=pt-BR&gl=BR&ceid=BR:pt-419"
    request = urllib.request.Request(url, headers={"User-Agent": "Reis-Nature-Educational-Project"})
    with urllib.request.urlopen(request, timeout=12) as response:
        root = ET.fromstring(response.read())
    items = []
    for item in root.findall("./channel/item")[:6]:
        title = item.findtext("title", "").strip()
        link = item.findtext("link", "").strip()
        published = item.findtext("pubDate", "").strip()
        source_node = item.find("source")
        source = source_node.text.strip() if source_node is not None and source_node.text else "Google Notícias"
        if title and link:
            items.append({"title": title, "link": link, "source": source, "date": published})
    return {"items": items}


class ReisHandler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self.send_json(200, {"status": "ok", "project": "Reis Climate"})
            return
        if parsed.path == "/api/news":
            try:
                self.send_json(200, get_recent_news())
            except (urllib.error.URLError, TimeoutError, ET.ParseError):
                self.send_json(502, {"items": [], "error": "Notícias temporariamente indisponíveis"})
            return
        if parsed.path == "/api/weather":
            params = urllib.parse.parse_qs(parsed.query)
            try:
                lat = float(params["lat"][0])
                lon = float(params["lon"][0])
                if not -90 <= lat <= 90 or not -180 <= lon <= 180:
                    raise ValueError
                data = get_weather(lat, lon)
                data["summary"] = summarize_weather(data, f"{lat:.3f}, {lon:.3f}")
                self.send_json(200, data)
            except (KeyError, ValueError, urllib.error.URLError, TimeoutError):
                self.send_json(502, {"error": "Não foi possível consultar o serviço meteorológico"})
            except Exception:
                self.send_json(502, {"error": "Erro temporário no serviço climático"})
            return
        self.send_json(404, {"error": "Endpoint não encontrado"})

    def log_message(self, format, *args):
        return


def run(host=None, port=None):
    host = host or os.environ.get("HOST", "0.0.0.0")
    port = port or int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), ReisHandler)
    print(f"Reis Climate API em http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    run()
