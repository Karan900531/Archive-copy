import React from "react";
import { useState } from "react";

export default function Dropdown({ name, list }) {
  const [show, setShow] = useState(false);
  const [Name, setName] = useState(name);

  return (
    <div>
      <button
        className="d-flex align-items-center dropdown_btn"
        onClick={() => {
          setShow(!show);
        }}
      >
        {Name}
        {show ? <i className="fa fa-caret-up"></i> : <i className="fa fa-caret-down"></i>}
      </button>

      <div id={show ? "overlay" : undefined} onClick={() => setShow(false)}></div>

      <div className={show ? "show_options" : undefined}>
        {show ? (
          <ul>
            {list.map((elem) => {
              return (
                <li
                  onClick={() => {
                    setName(elem);
                    setShow(false);
                  }}
                >
                  {elem}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
