import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "react-bootstrap";
import { erc20ABI, readContracts, useAccount, useChainId, useContractRead } from "wagmi";

import "./SelectTokenModal.scss";
import eth from "../../Assets/eth.png";
import { defaultNativeTokens, defaultTokens, usdtTokenAddress } from "../../utils/address";
import { IToken } from "../../constants/types";
import { useDebounceValue } from "usehooks-ts";
import { ethers, formatUnits } from "ethers";
import { getTokenBalance } from "../../utils/liquidity";
import { formatNumber } from "../../utils/helpers";
import { useUserStore } from "../../store/userStore";
import { zeroAddress } from "viem";

interface ISelectTokenModalProps {
  openModal: boolean;
  setOpenModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedToken: IToken | null;
  setSelectedToken: React.Dispatch<React.SetStateAction<IToken | null>>;
}

const SelectTokenModal: React.FC<ISelectTokenModalProps> = ({
  openModal,
  setOpenModal,
  selectedToken,
  setSelectedToken,
}) => {
  const chainId = useChainId();
  const [searchToken, setSearchToken] = useState("");
  const [debouncedValue] = useDebounceValue(searchToken, 500);
  const { address } = useAccount();
  const [fetchingStatus, setFetchingStatus] = useState<
    "PENDING" | "ERROR" | "SUCCESS" | undefined
  >();
  const [tokenInfo, setTokenInfo] = useState<IToken | null>(null);
  const balance = useUserStore((store) => store.balance);

  const handleGetTokenInfo = useCallback(async () => {
    try {
      if (!address) return;
      if (!debouncedValue) return;

      if (!ethers.isAddress(debouncedValue)) return;

      setFetchingStatus("PENDING");

      const data = await readContracts({
        contracts: [
          { abi: erc20ABI, address: debouncedValue as any, functionName: "decimals", chainId },
          { abi: erc20ABI, address: debouncedValue as any, functionName: "symbol", chainId },
        ],
      });

      setTokenInfo({
        chainId,
        decimals: data["0"]?.result as any,
        tokenAddress: debouncedValue as any,
        symbol: data["1"]?.result as any,
        balance: await getTokenBalance(debouncedValue, address),
      });
      setFetchingStatus("SUCCESS");
    } catch (error) {
      setFetchingStatus("ERROR");
    }
  }, [debouncedValue]);

  useEffect(() => {
    handleGetTokenInfo();
  }, [handleGetTokenInfo]);

  return (
    <Modal
      show={openModal}
      onHide={() => {
        setOpenModal(false);
      }}
      centered
    >
      <div className="modal-section p-3 SelectTokenModal ">
        <div className="d-flex justify-content-between">
          <div className="d-flex flex-column">
            <label>
              <h3 style={{ color: "#fff" }}>Select a token</h3>
            </label>

            <label>You can search and select any token by Name, CA, Symbol at ProDex</label>
          </div>

          <div>
            <button
              className="btn"
              onClick={() => {
                setOpenModal(false);
              }}
            >
              <i className="fa fa-times" style={{ color: "#fff" }} aria-hidden="true"></i>
            </button>
          </div>
        </div>
        <div className="modal_search mb-2">
          <input
            type="text"
            placeholder="search by token name or address"
            className="text-white"
            value={searchToken}
            onChange={(e) => setSearchToken(e.target.value)}
          />
          <i className="fa fa-search" aria-hidden="true"></i>
        </div>
        {/* 
        <div className="mt-4 chain_list_section">
          <span className="chain_select">
            <img src={eth} width={20} />
            ETH
          </span>

          <span className="chain_select">
            <img src={Eightbitchain} width={20} />
            w8Bit
          </span>
        </div> */}

        {fetchingStatus === "PENDING" && <div className="text-center">loading...</div>}

        {/* <div className="mt-3">
          <div className="modal_tabs">
            <button className="btn active_modal_tabs">All</button>

            <button className="btn">Imported</button>
          </div>
        </div> */}

        {/* <div className="text-center mt-3 imported_tokens">
          <label>No results found.</label>
        </div> */}
        <div className="d-flex flex-column">
          {tokenInfo ? (
            <button
              className="token-btn d-flex justify-content-between align-items-center"
              onClick={() => {
                setSelectedToken(tokenInfo);
                setOpenModal(false);
              }}
            >
              <p> {tokenInfo.symbol}</p>
              <b>{!tokenInfo.balance ? 0 : formatNumber(tokenInfo.balance, 0, 6)}</b>
            </button>
          ) : (
            <>
              {defaultNativeTokens
                .filter((f) => f.chainId === chainId)
                .map((m, i) => (
                  <button
                    className="token-btn d-flex justify-content-between align-items-center"
                    style={{
                      backgroundColor:
                        selectedToken?.tokenAddress?.toLowerCase() === m.tokenAddress?.toLowerCase()
                          ? "rgba(0, 0, 0, 0.8)"
                          : "transparent",
                    }}
                    key={i.toString()}
                    onClick={() => {
                      setSelectedToken(m);
                      setOpenModal(false);
                    }}
                  >
                    <p> {m.symbol}</p>
                    <b>{!balance ? 0 : formatNumber(balance, 0, 6)}</b>
                  </button>
                ))}
              {defaultTokens
                .filter((f) => f.chainId === chainId)
                .map((m, i) => (
                  <TokenCard
                    key={i.toString()}
                    {...m}
                    selectedToken={selectedToken}
                    setOpenModal={setOpenModal}
                    setSelectedToken={setSelectedToken}
                  />
                ))}
              {/* {usdtTokenAddress
                .filter((f) => f.chainId === chainId)
                .map((m, i) => (
                  <button
                    className="token-btn"
                    key={i.toString()}
                    onClick={() => {
                      setSelectedToken(m);
                      setOpenModal(false);
                    }}
                  >
                    {m.symbol}
                  </button>
                ))} */}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

interface ITokenCardProps extends IToken {
  selectedToken: IToken | null;
  setSelectedToken: React.Dispatch<React.SetStateAction<IToken | null>>;
  setOpenModal: (value: React.SetStateAction<boolean>) => void;
}

const TokenCard: React.FC<ITokenCardProps> = ({
  decimals,
  symbol,
  tokenAddress,
  chainId,
  selectedToken,
  setSelectedToken,
  setOpenModal,
}) => {
  const { address } = useAccount();

  const { data } = useContractRead({
    abi: erc20ABI,
    address: (tokenAddress || zeroAddress) as any,
    functionName: "balanceOf",
    args: [address as any],
  });

  return (
    <button
      className="token-btn d-flex justify-content-between align-items-center"
      style={{
        backgroundColor:
          selectedToken?.tokenAddress?.toLowerCase() === tokenAddress?.toLowerCase()
            ? "rgba(0, 0, 0, 0.8)"
            : "transparent",
      }}
      onClick={() => {
        setSelectedToken({
          decimals,
          symbol,
          tokenAddress,
          chainId,
          balance: Number(formatUnits(data || BigInt(0), decimals)),
        });
        setOpenModal(false);
      }}
    >
      <p> {symbol}</p>
      <b>{!data ? 0 : formatNumber(Number(formatUnits(data, decimals)), 0, 6)}</b>
    </button>
  );
};

export default SelectTokenModal;
