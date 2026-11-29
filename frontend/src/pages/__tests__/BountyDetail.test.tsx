import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAsync } from "../../../lib/useAsync";
import { BountyDetail } from "../BountyDetail";
import { CopyButton } from "../../../components/ui";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));