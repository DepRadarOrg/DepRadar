import { useTranslation } from "react-i18next";
import { useAsync } from "../lib/useAsync";
import {
  getAdmin,
  getPendingAdmin,
  CONTRACT_ID,
  NETWORK,
} from "../lib/contract";
import { DRIPS_PROJECT_URL, fetchDripsFunding } from "../lib/drips";

export function About() {
  const { t } = useTranslation();
  const admin = useAsync(getAdmin, "admin");
  const pendingAdmin = useAsync(getPendingAdmin, "pendingAdmin");
  const dripsFunding = useAsync(fetchDripsFunding, "dripsFunding");

  return (
    <div className="page about-page">
      <h1>{t("about.title")}</h1>
      <p className="about-intro">{t("about.intro")}</p>

      <section className="about-section" aria-labelledby="contract-heading">
        <h2 id="contract-heading">{t("about.contract")}</h2>
        <dl className="about-details">
          <dt>{t("about.contractId")}</dt>
          <dd data-testid="contract-id">{CONTRACT_ID ?? t("about.unknown")}</dd>
          <dt>{t("about.network")}</dt>
          <dd data-testid="network">{NETWORK ?? t("about.unknown")}</dd>
        </dl>
      </section>

      <section className="about-section" aria-labelledby="admin-heading">
        <h2 id="admin-heading">{t("about.administration")}</h2>
        {admin.status === "loading" && <p>{t("about.loadingAdmin")}</p>}
        {admin.status === "error" && (
          <p className="error" role="alert">
            {t("about.failedAdmin", { message: admin.error.message })}
          </p>
        )}
        {admin.status === "success" && (
          <dl className="about-details">
            <dt>{t("about.currentAdmin")}</dt>
            <dd data-testid="current-admin">{admin.data ?? t("about.notSet")}</dd>
            <dt>{t("about.pendingAdmin")}</dt>
            <dd data-testid="pending-admin">
              {pendingAdmin.status === "loading"
                ? t("about.loading")
                : pendingAdmin.status === "error"
                  ? t("about.unavailable")
                  : (pendingAdmin.data ?? t("about.none"))}
            </dd>
          </dl>
        )}
      </section>

      <section className="about-section" aria-labelledby="rules-heading">
        <h2 id="rules-heading">{t("about.rules")}</h2>

        <h3>{t("about.claims")}</h3>
        <ul>
          <li>{t("about.claimsRule1")}</li>
          <li>{t("about.claimsRule2")}</li>
          <li>{t("about.claimsRule3")}</li>
        </ul>

        <h3>{t("about.refunds")}</h3>
        <ul>
          <li>{t("about.refundsRule1")}</li>
          <li>{t("about.refundsRule2")}</li>
        </ul>
      </section>

      <section className="about-section" aria-labelledby="funding-heading">
        <h2 id="funding-heading">{t("about.funding")}</h2>
        <p>{t("about.fundingIntro")}</p>
        <p>
          <a
            href={dripsFunding.status === "success" ? dripsFunding.data.projectUrl : DRIPS_PROJECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="drips-project-link"
          >
            {t("about.dripsProjectLink")}
          </a>
        </p>

        <h3>{t("about.splitsHeading")}</h3>
        {dripsFunding.status === "loading" && <p>{t("about.loadingSplits")}</p>}
        {dripsFunding.status === "error" && (
          <p data-testid="drips-splits-fallback">{t("about.splitsUnavailable")}</p>
        )}
        {dripsFunding.status === "success" && dripsFunding.data.splits.length === 0 && (
          <p data-testid="drips-splits-empty">{t("about.noSplits")}</p>
        )}
        {dripsFunding.status === "success" && dripsFunding.data.splits.length > 0 && (
          <ul data-testid="drips-splits">
            {dripsFunding.data.splits.map((split) => (
              <li key={`${split.category}:${split.recipient}`}>
                <span>{split.recipient}</span>{" "}
                <span>
                  ({split.category === "maintainers"
                    ? t("about.splitMaintainers")
                    : t("about.splitDependencies")}
                  ) — {split.percentage}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default About;
