import {
  Component,
  lazy,
  Suspense,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useT } from "./i18n";
import { hasWebGL } from "./webgl";
import data from "./kzRegions.json";
import "./kazakhstan-map.css";

// three.js loads only when the browser can draw it; everyone else gets the table.
const Scene = lazy(() => import("./KazakhstanScene"));

const fmt = (n: number) => n.toLocaleString("ru-KZ");

/**
 * Retail trade per person in each region of Kazakhstan, from the official statistics
 * (stat.gov.kz). A 3D bar stands on each regional centre; the same numbers are in the table.
 */
export function KazakhstanMap() {
  const { lang } = useT();
  const kk = lang === "kk";
  const [gl] = useState(hasWebGL);
  const [lost, setLost] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const year = data.years[data.years.length - 1];
  const regions = useMemo(
    () =>
      [...data.regions]
        .map((r) => ({
          region: r.region,
          label: kk ? r.name_kk : r.name_ru,
          centre: r.centre,
          lat: r.lat,
          lon: r.lon,
          value: r.per_capita_2025_kzt,
          previous: r.per_capita_2024_kzt,
        }))
        .sort((a, b) => b.value - a.value),
    [kk],
  );
  const chosen = regions.find((r) => r.region === selected);
  const draw = gl && !lost;
  return (
    <div className="kzmap">
      <h2>
        {kk
          ? "Қазақстан: өңірлер бойынша бөлшек сауда"
          : "Казахстан: розничная торговля по областям"}
      </h2>
      <p className="kzmap-lede">
        {kk
          ? `Жан басына шаққандағы бөлшек сауда айналымы, ${year} жыл, теңге. Ресми деректер: Ұлттық статистика бюросы.`
          : `Розничный оборот на душу населения, ${year} год, тенге. Официальные данные Бюро национальной статистики.`}
      </p>
      {draw && (
        <div
          className="kzmap-stage"
          role="img"
          aria-label={
            kk
              ? "Қазақстанның 3D картасы: өңірлік орталықтардағы бағандар"
              : "3D-карта Казахстана: столбцы в центрах областей"
          }
        >
          <Suspense fallback={<div className="kzmap-wait" />}>
            <ErrorCatch onError={() => setLost(true)}>
              <Scene
                regions={regions}
                selected={selected}
                onSelect={setSelected}
              />
            </ErrorCatch>
          </Suspense>
        </div>
      )}
      {chosen && (
        <p className="kzmap-pick" role="status">
          <strong>{chosen.label}</strong> · {chosen.centre} ·{" "}
          {fmt(chosen.value)} ₸
        </p>
      )}
      <div className="kzmap-table">
        <table>
          <thead>
            <tr>
              <th>{kk ? "Өңір" : "Область"}</th>
              <th>{data.years[0]}</th>
              <th>{year}</th>
            </tr>
          </thead>
          <tbody>
            {regions.map((r) => (
              <tr
                key={r.region}
                className={r.region === selected ? "kzmap-row--on" : undefined}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="kzmap-link"
                    onClick={() =>
                      setSelected(r.region === selected ? null : r.region)
                    }
                  >
                    {r.label}
                  </button>
                </th>
                <td>{fmt(r.previous)}</td>
                <td>{fmt(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="kzmap-note">
        {kk
          ? `Бағанның орны — өңір орталығы (шекара емес). Көрсетілгені ${data.regions.length}/20 өңір: Алматы облысы, Шығыс Қазақстан (файлда 2025 жоқ), Жетісу (шама сәйкес емес) және Ұлытау (файл жоқ) қосылмады. Бұл орташа табыс емес: Астана мен Алматы — көрші өңірлерге де сауда жасайтын орталықтар.`
          : `Положение столбца — центр области (не граница). Показано ${data.regions.length} из 20 регионов: Алматинская и Восточно-Казахстанская (в файле нет 2025 года), Жетісу (значения не в масштабе на человека) и Ұлытау (нет файла) не включены. Это не доход жителей: Астана и Алматы торгуют и для соседних областей.`}
      </p>
      <p className="kzmap-note">
        <a href={data.page} target="_blank" rel="noreferrer">
          {kk
            ? "Ресми дереккөз · stat.gov.kz"
            : "Официальный источник · stat.gov.kz"}
        </a>
        {" · "}
        {kk ? "жүктелді " : "загружено "}
        {data.source.retrieved_at.slice(0, 10)}
      </p>
    </div>
  );
}

class ErrorCatch extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
