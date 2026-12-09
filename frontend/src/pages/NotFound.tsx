import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function NotFound() {
  const { t } = useTranslation();
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <p className="not-found-code" aria-hidden="true">
        404
      </p>
      <h1 id="not-found-title">{t("app.notFound")}</h1>
      <p className="muted not-found-body">{t("app.notFoundBody")}</p>
      <Link to="/" className="btn btn-primary">
        {t("app.backToBoard")}
      </Link>
    </section>
  );
}
