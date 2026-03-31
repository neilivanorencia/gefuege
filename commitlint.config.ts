const capitalizedSubject = {
  rules: {
    /**
     * Requires the subject to start with a capital letter.
     * @param commit - The parsed commit.
     * @param commit.subject - The text after `type: `.
     * @returns Whether it passes, and the message shown when it does not.
     */
    "subject-capitalized": ({ subject }: { subject: string | null }) =>
      [
        /^[A-Z]/.test(subject ?? ""),
        "subject must start with a capital letter",
      ] as const,
  },
};

/** Conventional Commits in the house style: `type: Capitalized imperative subject`, then one unwrapped paragraph. */
const config = {
  extends: ["@commitlint/config-conventional"],
  plugins: [capitalizedSubject],
  rules: {
    // The capital-letter check replaces the preset's case rule.
    "subject-case": [0],
    "subject-capitalized": [2, "always"],
    "header-max-length": [2, "always", 72],
    "body-leading-blank": [2, "always"],
    "footer-leading-blank": [2, "always"],
    // Bodies are one unwrapped paragraph, so line length is not limited.
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};

export default config;
