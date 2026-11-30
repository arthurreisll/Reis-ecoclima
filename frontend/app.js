const weatherCodes = {
  0:"Céu limpo",1:"Predominantemente limpo",2:"Parcialmente nublado",3:"Nublado",
  45:"Nevoeiro",48:"Nevoeiro depositante",51:"Garoa fraca",53:"Garoa moderada",
  55:"Garoa intensa",61:"Chuva fraca",63:"Chuva moderada",65:"Chuva forte",
  80:"Chuva passageira",81:"Chuva passageira forte",82:"Chuva passageira intensa",
  95:"Trovoada",96:"Trovoada com granizo",99:"Trovoada forte com granizo"
};

const locationNames = {
  "-3.119,-60.0216":"Manaus, AM",
  "-1.455,-48.502":"Belém, PA",
  "-8.761,-63.903":"Porto Velho, RO",
  "-15.598,-56.099":"Cuiabá, MT"
};

const apiBase = window.REIS_CONFIG?.apiBase || "";
const refreshButton = document.getElementById("refresh-weather");
let refreshInProgress = false;
let lastDashboardRefresh = 0;

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error(`Serviço respondeu com HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWeather(latitude, longitude, locationName) {
  if (apiBase) {
    try {
      return await fetchJson(`${apiBase}/api/weather?lat=${latitude}&lon=${longitude}`);
    } catch (error) {
      console.warn("API climática indisponível; tentando Open-Meteo diretamente.", error);
    }
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,rain,weather_code,wind_speed_10m&hourly=precipitation_probability&timezone=America/Sao_Paulo&forecast_days=1`;
  const raw = await fetchJson(url);
  return {
    location: locationName,
    temperature: raw.current.temperature_2m,
    humidity: raw.current.relative_humidity_2m,
    rain: raw.current.rain,
    weatherCode: raw.current.weather_code,
    windSpeed: raw.current.wind_speed_10m,
    probability: raw.hourly?.precipitation_probability?.[0] ?? 0
  };
}

async function fetchNews() {
  if (!apiBase) throw new Error("API de notícias não configurada neste site.");
  const result = await fetchJson(`${apiBase}/api/news`);
  if (!Array.isArray(result.items)) throw new Error("Resposta de notícias inválida.");
  return result.items;
}

function renderWeather(data, locationName) {
  const code = Number(data.weatherCode);
  document.getElementById("temperature").textContent = Math.round(data.temperature);
  document.getElementById("weather-description").textContent =
    weatherCodes[code] || "Condição meteorológica atualizada";
  document.getElementById("wind-speed").textContent = `${Math.round(data.windSpeed)} km/h`;
  document.getElementById("humidity").textContent = `${Math.round(data.humidity)}%`;
  document.getElementById("rain").textContent = `${Number(data.rain).toFixed(1)} mm`;
  document.getElementById("probability").textContent = `${Math.round(data.probability)}%`;
  document.getElementById("weather-location").textContent = locationName;
  document.getElementById("weather-updated").textContent =
    `Clima consultado: ${new Date().toLocaleString("pt-BR")}`;

  const index = Array.from(document.getElementById("location-select").options)
    .findIndex(option => option.value === document.getElementById("location-select").value);
  const positions = [[255,175],[340,190],[185,220],[410,300]];
  const [x,y] = positions[index] || positions[0];
  document.getElementById("map-marker").setAttribute("transform", `translate(${x} ${y})`);
}

function renderNews(items) {
  const container = document.getElementById("news-grid");
  if (!items.length) {
    container.innerHTML = '<p class="news-status">Nenhuma notícia recente foi retornada pela fonte.</p>';
    return;
  }

  const escapeHtml = value => String(value).replace(/[&<>"']/g, char =>
    ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char])
  );
  container.innerHTML = items.slice(0, 3).map(item => {
    let link;
    try {
      link = new URL(item.link);
    } catch (error) {
      return "";
    }
    if (link.protocol !== "https:") return "";
    const date = new Date(item.date);
    const formattedDate = Number.isNaN(date.getTime())
      ? "Data não informada"
      : date.toLocaleString("pt-BR");
    return `<a class="news-card" href="${escapeHtml(link.href)}" target="_blank" rel="noopener">
      <span>${escapeHtml(item.source)}</span><h4>${escapeHtml(item.title)}</h4><small>${escapeHtml(formattedDate)}</small>
    </a>`;
  }).join("");
}

function renderSummary(weather, news, locationName) {
  const conditions = weather.rain > 0
    ? `há ${Number(weather.rain).toFixed(1)} mm de chuva; atenção a áreas alagáveis`
    : Number(weather.windSpeed) > 25
      ? `o vento está forte, com ${Math.round(weather.windSpeed)} km/h`
      : `${weatherCodes[Number(weather.weatherCode)] || "condições variáveis"}, ${Math.round(weather.temperature)} °C`;
  const headline = news && news.length
    ? ` Notícia recente: “${news[0].title}” (${news[0].source}).`
    : "";
  document.getElementById("weather-summary").textContent =
    `${locationName}: ${conditions}.${headline} Resumo automático dos dados públicos, não substitui alertas oficiais.`;
}

async function refreshDashboard() {
  if (refreshInProgress) return;
  refreshInProgress = true;
  refreshButton.disabled = true;
  refreshButton.setAttribute("aria-busy", "true");
  refreshButton.textContent = "Atualizando...";
  document.getElementById("news-updated").textContent = "Buscando notícias e clima...";

  const select = document.getElementById("location-select");
  const requestedLocation = select.value;
  const [lat, lon] = select.value.split(",");
  const locationName = locationNames[select.value];
  document.getElementById("weather-location").textContent = locationName;
  document.getElementById("weather-description").textContent = "Atualizando condições...";

  try {
    const [weatherResult, newsResult] = await Promise.allSettled([
      fetchWeather(lat, lon, locationName),
      fetchNews()
    ]);

    const weather = weatherResult.status === "fulfilled" ? weatherResult.value : null;
    const news = newsResult.status === "fulfilled" ? newsResult.value : null;
    if (weather) {
      renderWeather(weather, locationName);
    } else {
      document.getElementById("weather-description").textContent = "Dados temporariamente indisponíveis";
      document.getElementById("weather-updated").textContent = "Falha ao atualizar clima; tente novamente.";
    }
    if (news) {
      renderNews(news);
      document.getElementById("news-updated").textContent =
        `Notícias atualizadas: ${new Date().toLocaleString("pt-BR")}`;
    } else {
      document.getElementById("news-updated").textContent =
        "Notícias indisponíveis; confira os links oficiais abaixo.";
    }
    if (weather) renderSummary(weather, news, locationName);
    lastDashboardRefresh = Date.now();
  } finally {
    refreshInProgress = false;
    refreshButton.disabled = false;
    refreshButton.setAttribute("aria-busy", "false");
    refreshButton.textContent = "Atualizar clima e notícias";
    if (select.value !== requestedLocation) refreshDashboard();
  }
}

const demonstrations = {
  solar: {
    title:"O caminho da energia solar",
    label:"TECNOLOGIA 1",
    text:"A luz solar excita elétrons em células fotovoltaicas. O controlador regula a tensão, a bateria guarda energia útil e o inversor transforma a corrente para equipamentos compatíveis.",
    formula:"P = V × I",
    formulaText:"Potência (W) = tensão (V) × corrente (A)"
  },
  eolica: {
    title:"Como o vento vira eletricidade",
    label:"TECNOLOGIA 2",
    text:"O vento move as pás e gira um eixo mecânico. Um gerador transforma o movimento em energia elétrica, que é retificada e controlada antes de carregar baterias ou abastecer cargas.",
    formula:"P = ½ × ρ × A × v³",
    formulaText:"A potência disponível depende da área, densidade do ar e cubo da velocidade."
  },
  kits: {
    title:"Como a floresta é protegida contra queimadas",
    label:"PREVENÇÃO 3",
    text:"Satélites ajudam a detectar focos de calor; equipes verificam o alerta e brigadas podem usar aceiros planejados, ferramentas e água para conter o fogo. Para-raios com haste, condutor e aterramento corretamente projetados ajudam a proteger edificações expostas, mas não impedem incêndios na floresta.",
    formula:"Detectar → Verificar → Responder",
    formulaText:"Para-raios protegem estruturas; monitoramento e brigadas atuam na prevenção e resposta a incêndios."
  }
};

function switchDemo(source) {
  document.querySelectorAll("[data-source]").forEach(button => {
    const active = button.dataset.source === source;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".demo-view").forEach(view => view.classList.remove("active"));
  const viewId = source === "kits" ? "kit-demo" : `${source}-demo`;
  document.getElementById(viewId).classList.add("active");

  const demo = demonstrations[source];
  document.getElementById("demo-description").innerHTML =
    `<span>${demo.label}</span><h3>${demo.title}</h3><p>${demo.text}</p>`;
  document.querySelector(".formula-card").innerHTML =
    `<small>RELACIONAMENTO DIDÁTICO</small><strong>${demo.formula}</strong><p>${demo.formulaText}</p>`;
  document.getElementById("demo-canvas").setAttribute("aria-label", `Animação 2D: ${demo.title}`);
}

document.querySelectorAll("[data-source]").forEach(button => {
  button.addEventListener("click", () => switchDemo(button.dataset.source));
});
document.getElementById("location-select").addEventListener("change", refreshDashboard);
refreshButton.addEventListener("click", refreshDashboard);
refreshDashboard();
setInterval(() => {
  if (document.visibilityState === "visible") refreshDashboard();
}, 5 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Date.now() - lastDashboardRefresh >= 5 * 60 * 1000) {
    refreshDashboard();
  }
});
