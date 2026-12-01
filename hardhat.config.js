require("@nomicfoundation/hardhat-toolbox");
const { vars } = require("hardhat/config");

// Variáveis de configuração (nunca coloque chaves no código!):
//   npx hardhat vars set INFURA_API_KEY
//   npx hardhat vars set SEPOLIA_PRIVATE_KEY
//   npx hardhat vars set ETHERSCAN_API_KEY   (opcional, para verificar o contrato)
//   npx hardhat vars set SEPOLIA_RPC_URL     (opcional, outro nó se a Infura falhar,
//                                             ex.: https://ethereum-sepolia-rpc.publicnode.com)
const INFURA_API_KEY = vars.get("INFURA_API_KEY", "");
const SEPOLIA_PRIVATE_KEY = vars.get("SEPOLIA_PRIVATE_KEY", "");
const ETHERSCAN_API_KEY = vars.get("ETHERSCAN_API_KEY", "");
const SEPOLIA_RPC_URL = vars.get(
  "SEPOLIA_RPC_URL",
  INFURA_API_KEY ? `https://sepolia.infura.io/v3/${INFURA_API_KEY}` : "https://ethereum-sepolia-rpc.publicnode.com"
);

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: SEPOLIA_PRIVATE_KEY ? [SEPOLIA_PRIVATE_KEY] : [],
      timeout: 120_000, // ms por requisição (redes de teste podem demorar)
    },
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY,
  },
};
