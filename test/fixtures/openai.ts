export function buildFakeOpenAIToken(accountID: string): string {
  const claims = { "https://api.openai.com/auth": { chatgpt_account_id: accountID } };
  return `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`;
}
