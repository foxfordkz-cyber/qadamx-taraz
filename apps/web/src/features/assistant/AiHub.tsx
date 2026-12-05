import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/auth";
import { useI18n } from "../../shared/i18n";
import { QadamChat } from "./Chat";
import "./ai-hub.css";

type Tool = {
  key: string;
  to: string;
  icon: string;
  title: [string, string];
  text: [string, string];
  runs: [string, string];
  live?: boolean;
};

/** Every AI / deep-learning tool of the cabinet, with where it actually runs. */
const tools: Tool[] = [
  {
    key: "voice",
    to: "/seller/sale?entry=voice",
    icon: "🎙",
    title: ["Голос → черновик продажи", "Дауыс → сатылым нобайы"],
    text: [
      "Скажите фразу — AI заполнит сумму, оплату и клиента. Вы проверяете и подтверждаете.",
      "Бір сөйлем айтыңыз — AI сома, төлем мен клиентті толтырады. Сіз тексеріп, растайсыз.",
    ],
    runs: ["Gemini · сервер", "Gemini · сервер"],
  },
  {
    key: "photo",
    to: "/seller/sale?entry=photo",
    icon: "📷",
    title: ["Фото чека или тетради → текст", "Чек не дәптер суреті → мәтін"],
    text: [
      "Сфотографируйте запись о долге или чек — AI перепишет её в текст для черновика.",
      "Қарыз жазбасын не чекті суретке түсіріңіз — AI оны нобайға арналған мәтінге көшіреді.",
    ],
    runs: ["Gemini Vision · сервер", "Gemini Vision · сервер"],
  },
  {
    key: "chat",
    to: "/seller/ai#chat",
    icon: "✦",
    title: ["Чат на любой вопрос", "Кез келген сұраққа чат"],
    text: [
      "Данные точки, справка по сайту, документы, ваш файл и общие знания — с источниками.",
      "Нүкте деректері, сайт анықтамасы, құжаттар, файлыңыз және жалпы білім — дереккөзімен.",
    ],
    runs: ["Gemini + факты сервера + RAG", "Gemini + сервер фактілері + RAG"],
  },
  {
    key: "rag",
    to: "/seller/deep-learning#research-rag",
    icon: "📚",
    title: ["Ответы по источникам (RAG)", "Дереккөз бойынша жауап (RAG)"],
    text: [
      "Поиск BM25 по документам проекта и вашим файлам, ответ только со ссылкой на источник.",
      "Жоба құжаттары мен файлдарыңыздан BM25 іздеу, жауап тек дереккөз сілтемесімен.",
    ],
    runs: ["BM25 + Gemini · сервер", "BM25 + Gemini · сервер"],
  },
  {
    key: "week",
    to: "/seller/deep-learning#week",
    icon: "📈",
    title: ["Прогноз продаж на 7 дней", "7 күндік сатылым болжамы"],
    text: [
      "Свёрточная нейросеть (Conv1D) по истории вашей точки. Мало данных — скажет честно.",
      "Нүктеңіз тарихы бойынша Conv1D нейрожелісі. Дерек аз болса, ашық айтады.",
    ],
    runs: [
      "Deep learning · Python на сервере",
      "Deep learning · сервердегі Python",
    ],
  },
  {
    key: "compare",
    to: "/seller/deep-learning#coursework-lab",
    icon: "🧠",
    title: ["GRU · LSTM · MLP", "GRU · LSTM · MLP"],
    text: [
      "Сравнение рекуррентных сетей на открытых данных UCI: ошибка, сценарии, память модели.",
      "UCI ашық деректерінде рекуррентті желілерді салыстыру: қате, сценарий, модель жады.",
    ],
    runs: ["Deep learning · сервер", "Deep learning · сервер"],
  },
  {
    key: "pattern",
    to: "/seller/deep-learning#pattern",
    icon: "⚡",
    title: ["Отклонения от ритма точки", "Нүкте ырғағынан ауытқу"],
    text: [
      "Сравнивает последние дни с обычной неделей вашей точки и показывает, где продажи выбились.",
      "Соңғы күндерді нүктеңіздің әдеттегі аптасымен салыстырып, сатылым қай жерде ауытқығанын көрсетеді.",
    ],
    runs: ["Статистика · сервер", "Статистика · сервер"],
  },
  {
    key: "anomalies",
    to: "/seller/deep-learning#anomalies",
    icon: "🧬",
    title: ["Автоэнкодер аномалий", "Аномалия автоэнкодері"],
    text: [
      "Нейросеть-автоэнкодер на открытых данных UCI находит необычные периоды продаж.",
      "UCI ашық деректеріндегі автоэнкодер нейрожелісі сатылымның ерекше кезеңдерін табады.",
    ],
    runs: ["Deep learning · сервер", "Deep learning · сервер"],
  },
  {
    key: "cash",
    to: "/seller/deep-learning#cash",
    icon: "🛡",
    title: ["Стресс-тест денег на неделю", "Аптаға ақша стресс-тесті"],
    text: [
      "Что будет, если продажи упадут или долги не вернут: хватит ли денег на расходы.",
      "Сатылым түссе не қарыз қайтпаса не болады: шығынға ақша жете ме.",
    ],
    runs: ["Модель риска · браузер", "Тәуекел моделі · браузер"],
  },
  {
    key: "price",
    to: "/seller/deep-learning#price",
    icon: "₸",
    title: ["Цена и скидка без убытка", "Шығынсыз баға мен жеңілдік"],
    text: [
      "Минимальная безопасная цена и самая большая скидка, при которой остаётся прибыль.",
      "Пайда қалатын ең төменгі қауіпсіз баға мен ең үлкен жеңілдік.",
    ],
    runs: ["Расчёт · браузер", "Есеп · браузер"],
  },
  {
    key: "debt",
    to: "/seller/deep-learning#debt",
    icon: "⏳",
    title: ["Очередь долгов", "Қарыз кезегі"],
    text: [
      "Кому напомнить первым: сумма и возраст долга. Понятное правило, а не обученная модель.",
      "Алдымен кімге ескерту керек: сома мен қарыз жасы. Оқытылған модель емес, түсінікті ереже.",
    ],
    runs: ["Правило · сервер", "Ереже · сервер"],
  },
  {
    key: "basket",
    to: "/seller/deep-learning/basket",
    icon: "🧺",
    title: ["Дополнить корзину", "Себетті толықтыру"],
    text: [
      "Эмбеддинги товаров и нейросеть предлагают 3 товара, которые берут вместе.",
      "Тауар эмбеддингтері мен нейрожелі бірге алынатын 3 тауарды ұсынады.",
    ],
    runs: ["Нейросеть · браузер", "Нейрожелі · браузер"],
  },
  {
    key: "stock",
    to: "/seller/deep-learning/stock",
    icon: "📦",
    title: ["Запас P50 / P90", "Қор P50 / P90"],
    text: [
      "Обычный и осторожный спрос на неделю и сколько докупить.",
      "Аптаға әдеттегі және сақ сұраныс, қанша сатып алу керек.",
    ],
    runs: ["Квантильная модель · браузер", "Квантиль моделі · браузер"],
  },
];

const steps: [string, string][] = [
  [
    "Говорите, пишите или сфотографируйте",
    "Айтыңыз, жазыңыз не суретке түсіріңіз",
  ],
  ["AI делает только черновик", "AI тек нобай жасайды"],
  ["Вы проверяете и подтверждаете", "Сіз тексеріп, растайсыз"],
  ["Сервер считает итоги и долги", "Сервер қорытынды мен қарызды есептейді"],
  [
    "Нейросети ищут риски и прогноз",
    "Нейрожелілер тәуекел мен болжамды іздейді",
  ],
];

function NeuralArt() {
  // Decorative SVG network: three layers, pulses travel along the edges.
  const layers = [
    [18, 50, 82],
    [10, 30, 50, 70, 90],
    [26, 50, 74],
  ];
  const xs = [14, 50, 86];
  const edges: [number, number, number, number, number][] = [];
  layers
    .slice(0, -1)
    .forEach((layer, l) =>
      layer.forEach((y1) =>
        layers[l + 1].forEach((y2) =>
          edges.push([xs[l], y1, xs[l + 1], y2, edges.length]),
        ),
      ),
    );
  return (
    <svg className="ai-net" viewBox="0 0 100 100" aria-hidden="true">
      {edges.map(([x1, y1, x2, y2, i]) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          style={{ animationDelay: `${(i % 7) * 0.35}s` }}
        />
      ))}
      {layers.map((layer, l) =>
        layer.map((y, i) => (
          <circle
            key={`${l}-${i}`}
            cx={xs[l]}
            cy={y}
            r={l === 1 ? 3.2 : 4}
            style={{ animationDelay: `${(l * 3 + i) * 0.22}s` }}
          />
        )),
      )}
    </svg>
  );
}

export function AiHub() {
  const { locale } = useI18n();
  const { demo } = useAuth();
  const kk = locale === "kk" ? 1 : 0;
  const [request, setRequest] = useState<{ id: number; text: string }>();
  const insight =
    locale === "kk"
      ? "Нүктемнің деректеріне қарап, бүгінге бір нақты кеңес бер: нені тексеру керек?"
      : "Посмотри данные моей точки и дай один конкретный совет на сегодня: что проверить?";
  return (
    <div className="ai-hub">
      <section className="ai-hero">
        <div className="ai-hero-copy">
          <p className="ai-eyebrow">
            <span className="ai-live" aria-hidden="true" /> QADAM AI ·{" "}
            {tools.length} {locale === "kk" ? "құрал" : "инструментов"}
          </p>
          <h1>
            {locale === "kk"
              ? "AI сіздің нүктеңіз үшін"
              : "AI работает на вашу точку"}{" "}
            <span>
              {locale === "kk"
                ? "— шешім әрқашан сізде."
                : "— решение всегда за вами."}
            </span>
          </h1>
          <p>
            {locale === "kk"
              ? "Дауыс пен сурет нобайға айналады, чат кез келген сұраққа жауап береді, нейрожелілер тәуекел мен болжамды көрсетеді. Ақша операциясын тек сіз растайсыз."
              : "Голос и фото превращаются в черновики, чат отвечает на любой вопрос, нейросети показывают риски и прогноз. Денежную операцию подтверждаете только вы."}
          </p>
          <div className="ai-hero-actions">
            <a className="ai-btn ai-btn--blue" href="#chat">
              {locale === "kk" ? "Сұрақ қою" : "Задать вопрос"}
            </a>
            {!demo && (
              <button
                type="button"
                className="ai-btn ai-btn--ghost"
                onClick={() =>
                  setRequest((r) => ({ id: (r?.id ?? 0) + 1, text: insight }))
                }
              >
                {locale === "kk"
                  ? "Бүгінгі AI кеңесі ✦"
                  : "AI-совет на сегодня ✦"}
              </button>
            )}
          </div>
        </div>
        <NeuralArt />
      </section>

      <section
        className="ai-flow"
        aria-label={
          locale === "kk" ? "AI қалай көмектеседі" : "Как помогает AI"
        }
      >
        <h2>{locale === "kk" ? "AI қалай көмектеседі" : "Как помогает AI"}</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step[0]} style={{ animationDelay: `${index * 0.12}s` }}>
              <span>{step[kk]}</span>
            </li>
          ))}
        </ol>
      </section>

      <div id="chat" className="ai-chat-anchor">
        <QadamChat request={request} />
      </div>

      <section className="ai-tools" aria-labelledby="ai-tools-h">
        <h2 id="ai-tools-h">
          {locale === "kk"
            ? "Барлық AI және deep learning құралдары"
            : "Все AI и deep learning инструменты"}
        </h2>
        <ul>
          {tools.map((tool, index) => (
            <li key={tool.key} style={{ animationDelay: `${index * 0.05}s` }}>
              <Link to={tool.to} className="ai-tool">
                <span className="ai-tool-icon" aria-hidden="true">
                  {tool.icon}
                </span>
                <strong>{tool.title[kk]}</strong>
                <span className="ai-tool-text">{tool.text[kk]}</span>
                <span className="ai-tool-runs">{tool.runs[kk]}</span>
                <span className="ai-tool-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="ai-honest">
          {locale === "kk"
            ? "Ашық айтамыз: GRU/LSTM/MLP, себет пен қор модельдері UCI ашық деректерінде оқытылған, Қазақстан базарларында емес. Болжам — кепілдік емес. AI ақша операциясын жазбайды."
            : "Честно: модели GRU/LSTM/MLP, корзины и запаса обучены на открытых данных UCI, а не на рынках Казахстана. Прогноз — не гарантия. AI не записывает денежные операции."}
        </p>
      </section>
    </div>
  );
}
