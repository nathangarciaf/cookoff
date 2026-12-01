# 🍳 COOKOFF

dApp de **desafios culinários** na rede de teste **Sepolia**. Qualquer pessoa pode criar um *Desafio* (ex.: “Desafio de Tortas Inusitadas”) oferecendo uma recompensa em **COOK**, o token do sistema; a comunidade envia receitas temáticas e vota. Quando o prazo acaba (ou o criador encerra), o contrato paga automaticamente a receita mais votada.

## O token COOK

As recompensas não usam ETH: usam o **CookToken (COOK)**, um ERC-20 próprio (OpenZeppelin). Os tokens são criados (*mint*) na hora:

- **Bônus de boas-vindas:** ao entrar no sistema pela primeira vez, a carteira recebe **100 COOK grátis** (`claimWelcomeBonus`, uma vez por carteira).
- **Compra:** pouco ETH vira muito COOK, à taxa fixa de **1 ETH = 1.000.000 COOK** (0,001 ETH = 1.000 COOK) via `buyTokens`.

Só o criador de um desafio gasta COOK. Enviar receitas e votar é livre (paga-se apenas o gas da transação, em ETH).

## Regras

- O nome do desafio **deve conter “Desafio”** (sem diferenciar maiúsculas/minúsculas), com 8–80 bytes.
- O criador define a **duração** (1 minuto a 30 dias) e a **recompensa** (> 0 COOK, custodiada no contrato do desafio).
- Criar um desafio são duas transações: `approve` (autoriza a fábrica a mover seus COOK) e `createChallenge`.
- Qualquer pessoa, inclusive o criador, pode enviar receitas (até 100 por desafio).
- Cada carteira tem **2 votos por desafio**, em receitas diferentes, e **não pode votar na própria receita**.
- O **criador pode encerrar a qualquer momento**; após o prazo, **qualquer pessoa** pode finalizar.
- Vence a receita com mais votos; no empate, a enviada primeiro. Sem votos, os COOK voltam ao criador.

## Como os requisitos do projeto são atendidos

| Requisito | Onde |
|---|---|
| dApp com interface para interagir com o contrato | `frontend/` (React + Vite + ethers v6), build estático servível via HTTP |
| Contratos na Sepolia | `npm run deploy:sepolia` |
| **Modifiers** | `CookoffFactory`: `validChallengeName`, `withReward`, `validDuration`, `canFundReward`, `challengeExists`, `onlyChallenge` · `Challenge`: `initializer`, `onlyCreator`, `onlyOpen`, `notFinalized`, `onlyAfterDeadline`, `recipeExists`, `notOwnRecipe`, `hasVotesLeft`, `notVotedYet`, `validRecipeName`, `hasRoomForRecipes` · `CookToken`: `bonusNotClaimed`, `withEth`, `onlyOwner` |
| **Eventos** capturados pela interface | Fábrica: `ChallengeCreated`, `ChallengeFinalized` · Desafio: `RecipeSubmitted`, `VoteCast`, `ChallengeFinalized`, `RewardPaid` · Token: `WelcomeBonusClaimed`, `TokensPurchased`, `Transfer`, `EthWithdrawn`. O frontend escuta em tempo real (`frontend/src/lib/events.js` e `App.jsx`) e reage com feed “Ao vivo”, notificações, atualização dos placares e do saldo de COOK, destaque animado da receita votada e confete quando você vence. |
| **Contract Factory** | `CookoffFactory.createChallenge()` cria cada desafio como **clone EIP-1167** (`Clones.clone`, OpenZeppelin) do `Challenge` de referência, chama `initialize()` no clone e transfere para ele a recompensa em COOK |
| Fábrica **chama** os contratos criados | `finalizeChallenge(id)` → `Challenge.finalize()`; `getChallengeSummary(id)` / `getAllSummaries()` → `Challenge.getSummary()`. E o filho chama de volta `onChallengeFinalized()` para atualizar o ranking (`winsOf`, `earningsOf`). |
| **Testes unitários** | `test/Cookoff.js` (Hardhat + Mocha/Chai, 39 testes) |

## Estrutura

```
contracts/
  CookToken.sol          token ERC-20 COOK (bônus de boas-vindas + compra com ETH)
  CookoffFactory.sol     contrato principal (factory de clones + ranking)
  Challenge.sol          implementação de um desafio (receitas, votos, prêmio em COOK);
                         cada desafio é um clone EIP-1167 deste contrato
test/Cookoff.js          testes unitários
scripts/deploy.js        implanta token + implementação + fábrica e exporta ABIs/endereços p/ o frontend
scripts/seed.js          dados de exemplo na rede local
frontend/                dApp (Vite + React + ethers v6)
  src/contracts/         ABIs + addresses.json (gerados pelo deploy)
.github/workflows/pages.yml  publica o frontend no GitHub Pages a cada push
```

## Factory com clones (EIP-1167)

O `Challenge` é implantado **uma única vez** como implementação. Cada desafio criado pela fábrica é um *minimal proxy* de 45 bytes que repassa as chamadas via `DELEGATECALL` para a implementação: executa o código dela, mas com o armazenamento próprio. Como o construtor não roda nos clones, os dados iniciais são gravados por `initialize()` (modifier `initializer`, chamável uma única vez); a implementação tem o `initialize` travado com `_disableInitializers()`.

Gas medido na rede Hardhat:

| Operação | `new Challenge` | Clone | Diferença |
|---|---:|---:|---:|
| `createChallenge` | 1.653.293 | 385.354 | **−77%** |
| Bytecode de cada desafio | 7.174 bytes | 45 bytes | −99% |
| `submitRecipe` | 165.901 | 170.746 | +3% |
| `vote` | 120.488 | 125.275 | +4% |
| `close` (paga o vencedor) | 160.727 | 174.199 | +8% |
| Deploy único (fábrica + implementação) | 3.108.814 | 3.062.103 | −2% |

## Rodando localmente

Requisitos: Node.js 20+ e MetaMask.

```bash
npm install
npm --prefix frontend install
npm test                 # testes dos contratos
```

Em um terminal, suba a rede local (ela mostra 20 contas de teste com 10.000 ETH cada):

```bash
npx hardhat node
```

Em outro, implante, popule e abra o frontend:

```bash
npm run deploy:local
npm run seed:local       # opcional: 11 desafios, 41 receitas, 55 votos de exemplo
VITE_CHAIN_ID=31337 npm run frontend
```

O `VITE_CHAIN_ID=31337` faz o frontend usar a rede local (sem ele, o app usa os contratos da Sepolia registrados em `addresses.json`).

Abra http://localhost:5173. No MetaMask, adicione a rede `http://127.0.0.1:8545` (chainId 31337, o app oferece adicioná-la) e importe a chave privada de uma das contas exibidas pelo `npx hardhat node`. O seed usa as contas #0–#9; as #10–#19 ficam livres para você testar como usuário novo (e ganhar o bônus ao entrar).

> Toda vez que o `hardhat node` reinicia, a rede volta do zero: rode `deploy:local` (e o seed) de novo e, no MetaMask, use *Configurações → Avançado → Limpar dados da aba de atividades* para resetar o *nonce*.
