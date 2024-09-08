import React from "react";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div>


      <div className="row mx-0 no-gutter">
        <div className="col-12 mt-3">
          <div className="text-center">
          </div>
        

          <div className="hbtn-div" style={{ color: "white" }}>
            <button
              className="home-btn"
              style={{ color: "white" }}
              onClick={() => {
                navigate("/swap");
              }}
            >
              <i
                className="fa fa-exchange"
                style={{ marginRight: "10px", color: "white" }}
                aria-hidden="true"
              ></i>
              Swap Now
            </button>
          </div>
        </div>
      </div>


    </div>
  );
}
