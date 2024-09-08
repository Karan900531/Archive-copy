import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Modal } from "react-bootstrap";
import Modalpage from "./Modapagel";

import eth from "../Assets/eth.png";
import bnb from "../Assets/bnb.png";
import { IPairData, IPool } from "../constants/types";
import PoolBox from "./PoolBox";
import PoolTableRow from "./PoolTableRow";

interface IFarmingPoolProps {
  poolView: "Grid" | "List";
  pools: IPairData[];
}

export default function FarmingPool({ poolView, pools }: IFarmingPoolProps) {
  const [ROIModal, setROIModal] = useState(false);

  const navigate = useNavigate();

  return (
    <>
      {poolView == "Grid" ? (
        <>
          {!pools.length ? (
            <div className="mx-4 h-200">
              <p className="text-center" style={{ lineHeight: "200px" }}>
                No Pools Found
              </p>
            </div>
          ) : (
            <div className="pool_list_section mx-4">
              {pools.map((p) => (
                <PoolBox key={p.pair} {...p} />
              ))}
            </div>
          )}
        </>
      ) : !pools.length ? (
        <div className="mx-4 h-200">
          <p className="text-center" style={{ lineHeight: "200px" }}>
            No Pools Found
          </p>
        </div>
      ) : (
        <table className="farm_table_view">
          <thead>
            <tr>
              <th>Token Pair | Fee</th>

              <th>Pooled Supply</th>

              {/* <th>ARP</th> */}

              <th>TVL</th>

              <th>Fees</th>

              <th>My Liquidity</th>

              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {pools.map((m) => (
              <PoolTableRow key={m.pair} {...m} />
            ))}
          </tbody>
        </table>
      )}

      <Modal
        show={ROIModal}
        onHide={() => {
          setROIModal(false);
        }}
        // fullscreen={true}
        centered
      >
        <Modalpage />
      </Modal>
    </>
  );
}
