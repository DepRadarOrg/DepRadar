import { useTranslation } from "react-i18next";
import { useAsync } from "../lib/useAsync";
import {
  getAdmin,
  getPendingAdmin,
  listAllowedTokenMinimums,
  CONTRACT_ID,
  NETWORK,
} from "../lib/contract";
import { formatAmount, tokenSymbol } from "../lib/format";

export function About() {
  const { t } = useTranslation();
  const admin = useAsync(getAdmin, "admin");
  const pendingAdmin = useAsync(getPendingAdmin, "pendingAdmin");
  const tokenMinimums = useAsync(listAllowedTokenMinimums, "tokenMinimums");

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

      <section className="about-section" aria-labelledby="min-amounts-heading">
        <h2 id="min-amounts-heading">{t("about.minAmounts")}</h2>
        {tokenMinimums.status === "loading" && <p>{t("about.loadingMinAmounts")}</p>}
        {tokenMinimums.status === "error" && (
          <p className="error" role="alert">
            {t("about.failedMinAmounts", { message: tokenMinimums.error.message })}
          </p>
        )}
        {tokenMinimums.status === "success" && tokenMinimums.data.length === 0 && (
          <p data-testid="no-allowed-tokens">{t("about.noAllowedTokens")}</p>
        )}
        {tokenMinimums.status === "success" && tokenMinimums.data.length > 0 && (
          <dl className="about-details" data-testid="token-minimums">
            {tokenMinimums.data.map((item) => {
              const sym = tokenSymbol(item.token, item.symbol);
              return (
                <div key={item.token} data-testid={`token-min-${item.token}`}>
                  <dt>{sym}</dt>
                  <dd>
                    {item.minAmount > 0n
                      ? `${formatAmount(item.minAmount, item.decimals)} ${sym}`
                      : t("about.noMinimum")}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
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
    </div>
  );
}

export default About;
