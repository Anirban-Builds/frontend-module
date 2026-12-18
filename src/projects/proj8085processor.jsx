import "./styles/proj8085processor.css"
import AsyncHandler from "../utils/AsyncHandler"
import binarySearch from "../utils/BinarySearch"
import TableComp from "../components/common/tablecomp"
import { useEffect, useState } from "react"

const Proj8085processor = ({setPopup, setMsg})=>{
const [selectreg, setSelectReg] = useState({state : false, value : "", num : 0})
const [selectgrp, setSelectgrp] = useState({state : false, name : ""})
const [selectinstr, setSelectInstr] = useState({state : false, name : "", len : -1})
const [selectaddr, setSelectAddr] = useState({state : false, value : "", count : 0})
const [selectinp, setSelectInp] = useState({state : false, value : "", count : 0})
const [instrs, setInstrs] = useState(JSON.parse(localStorage.getItem("instrs")) || [])
const [res, setRes] = useState({state : false, status : -1})
const [loading, setLoading] = useState([false])
const [flagval, setFlagVal] = useState(JSON.parse(localStorage.getItem("reg")|| new Array(8).fill("0")))
const [stack_, setStack] = useState(JSON.parse(localStorage.getItem("stack"))||[])
const [registers, setRegisters] = useState(JSON.parse(localStorage.getItem("flags"))
 ||{A: "00", B: "00", C: "00", D: "00", E: "00", F: "00", H: "00", L: "00", PC: "0000", SP : "0000"
 })
const session_id_ = localStorage.getItem("session_id") || ""
const FLAGS = ["S", "Z", "X", "AC", "X", "P", "X", "CY"]

const REG_CLICKS = {
  "MOV": 2, "MVI": 1, "LXI": 1, "LDA": 1, "STA": 1, "LHLD": 1, "SHLD": 1,
  "LDAX": 1, "STAX": 1,
  "ADD": 1, "ADC": 1, "SUB": 1, "SBB": 1, "INR": 1, "DCR": 1,
  "ANA": 1, "XRA": 1, "ORA": 1, "CMP": 1, "CPI": 1,
  "JMP": 1, "JC": 1, "JNC": 1, "JZ": 1, "JNZ": 1, "JP": 1, "JM": 1,
  "CALL": 1, "CC": 1, "CNC": 1, "CZ": 1, "CNZ": 1, "CP": 1, "CM": 1,
}

const INSTR_GRPS = {
  "Data": {
    "MOV": 2, "MVI": 2, "LXI": 3, "LDA": 3, "STA": 3, "LHLD": 3, "SHLD": 3,
    "LDAX": 2, "STAX": 2, "XCHG": 1, "SPHL": 1
  },
  "Math": {
    "ADD": 1, "ADC": 1, "SUB": 1, "SBB": 1, "INR": 1, "DCR": 1
  },
  "Logic": {
    "ANA": 1, "XRA": 1, "ORA": 1, "CMP": 1, "CPI": 2, "RLC": 1, "RRC": 1,
    "RAL": 1, "RAR": 1, "CMA": 1, "CMC": 1, "STC": 1
},
  "Branch": {
    "JMP": 3, "JC": 3, "JNC": 3, "JZ": 3, "JNZ": 3, "JP": 3, "JM": 3,
    "CALL": 3, "CC": 3, "CNC": 3, "CZ": 3, "CNZ": 3, "CP": 3, "CM": 3,
    "RET": 1, "RC": 1, "RNC": 1, "RZ": 1, "RNZ": 1, "RP": 1, "RM": 1, "PCHL": 1
  },
  "Control": {
    "NOP": 1, "HLT": 1, "DI": 1, "EI": 1, "RIM": 1, "SIM": 1
  }
}

const DIGITS = ["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F"]
const REGS = [...DIGITS.slice(10, -1), "H", "L", "M"]

const HF_URL = ""

const handleInstrClick = (opcode, len) => {
  setSelectInstr({ state: true, name: opcode, len: len })
  if (Object.hasOwn(REG_CLICKS, opcode) && REG_CLICKS[opcode] > 0) {
    setSelectReg({ state: 0, name: "", num: REG_CLICKS[opcode] })
  } else {
    setSelectReg({ state: 1, name: "", num: 0 })
  }
}

const handleGrpClick = (grp) =>{
  setSelectgrp({state: true, name: grp})
}

const handleDigitClick = (digit)=>{
  
}

const handleRegClick = (name, num) => {
  const newName = selectreg.name ? selectreg.name + "," + name : name
  if (num > 1) {
    setSelectReg({ state: 0, name: newName, num: num - 1 })
    return
  }
  setSelectReg({ state: 1, name: newName, num: 0 })
}

const finishInstr = (data = "") => {
  const len = selectinstr.len
  const last = instrs[instrs.length - 1]
  const lastSize = last
    ? 1 + (last.byte_1 !== "X" ? 1 : 0) + (last.byte_2 !== "X" ? 1 : 0)
    : 0

  const newInstr = {
    address: last
      ? (parseInt(last.address, 16) + lastSize).toString(16).toUpperCase().padStart(4, "0")
      : "0040",
    value: selectinstr.name + " " + selectreg.name,
    byte_1: len >= 1 ? data.slice(0, 2) : "X",
    byte_2: len >= 2 ? data.slice(2, 4) : "X",
  }

  const updInstrs = [...instrs, newInstr]
  setInstrs(updInstrs)
  localStorage.setItem("instrs", JSON.stringify(updInstrs))
  setSelectAddr({ state: false, value: "", count: 0 })
  setSelectInstr({ state: false, name: "", len: -1 })
  setSelectInp({ state: false, value: "", count: 0 })
  setSelectReg({ state: 0, name: "", num: 0 })
}

const handleRunInstr = AsyncHandler(async ()=>{
   let reqStr = instrs.map(i =>{
      if(i.byte_1 !== "X"){
         if(i.byte_2 !== "X") return `${i.value} ${i.byte_1}${i.byte_2}H`
         return `${i.value} ${i.byte_1}H`
      }
      return i.value
      }).join("\n")
      // add HLT if not already added
      if(!instrs.length || instrs[instrs.length-1]["value"] !== "HLT")
         reqStr = reqStr + "\nHLT\n"
      setLoading([true, true])
      const res = await fetch(`${HF_URL}/exec`, {
      method : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: reqStr, session_id: session_id_})
      })
      const data = await res.json()
      setRes({state : true, status: `${data.code}`})
      if(data.status !== "OK"){
         setPopup(true)
         setMsg(data.message ? data.message :"Project run error 😨")
         setLoading([false, false])
         return
      }
      setLoading([false, false])
      const {session_id, cpu, flags, stack} = data.data
      localStorage.setItem("session_id", session_id)
      setRegisters({A: cpu.A, B: cpu.B, C: cpu.C, D: cpu.D, E: cpu.E,
         F: cpu.F, H: cpu.H, L: cpu.L, PC: cpu.PC, SP: cpu.SP,
      })
      localStorage.setItem("reg", JSON.stringify(registers))
      setFlagVal([
         String(flags.S), String(flags.Z), "X", String(flags.AC),
         "X", String(flags.P), "X", String(flags.CY),])
      localStorage.setItem("flags", JSON.stringify(flagval))
      setStack(stack)
      localStorage.setItem("stack", JSON.stringify(stack))
 })

 const handleClearInstr = ()=>{
    localStorage.removeItem("instrs")
    localStorage.removeItem("reg")
    localStorage.removeItem("flags")
    localStorage.removeItem("stack")
    setInstrs([])
    setFlagVal(new Array(8).fill("0"))
    setRegisters({A: "00", B: "00", C: "00", D: "00", E: "00", F: "00",
       H: "00", L: "00", PC: "0000", SP : "0000"})
    setStack([])
    // check if complete
 }

 const handleBtnCancel = () =>{

 }

 const handleBtnSkip = () =>{

 }

useEffect(() => {
  if (selectinstr.state && selectreg.state === 1 && selectinstr.len === 0) {
    finishInstr()
  }
}, [selectreg.state, selectinstr.state])

useEffect(()=>{
   return () => handleClearInstr()
  }, [])

    return (<>
 <div className="proj8085-main-div">
  <div className="proj8085-calc-div">
   {loading[0] ? <> Running Program...{' '}
     <svg className="spinner" viewBox="25 25 50 50">
       <circle cx="50" cy="50" r="20"/></svg></> :
     <div className="proj8085-panel-div">
       <div className="proj8085-flag-div">
         {FLAGS.map((flag, i) => (
           <div className="proj8085-flag-map-wrp-div" key={i}>
             <div className="proj8085-flglbl-div">{flag}</div>
             <div className="proj8085-flgval-div">{!flag.trim() ? "X" : flagval[i]}</div>
           </div>
         ))}
       </div>
       <div className="proj8085-panel-wrp-div">
         <div className="proj8085-status-div">
           {`${
             selectaddr.state ? "Entering Instruction..."
             : (selectaddr.value ? "Entering Address..."
             : (!instrs.length ? "Ready to Enter ✅"
             : (!res.state ? "Memory Saved ✅"
             : (res.status === "200" ? "Program Run Success ✅"
             : "Program Error❗"))))
           }`}
         </div>
         <div className="proj8085-display-div">
           {selectaddr.value ?
             selectaddr.value + " " + (selectinstr.state ?
             selectinstr.name + " " + (selectaddr.state ?
             (selectreg.name ?? "") + " " + (selectinp.value ?
             selectinp.value : "") : "") : "") : ""}
         </div>
       </div>
     </div>}

   {(!selectaddr.state ||
     (selectinstr.state && selectreg.state !== 0 && !selectinp.state && selectinstr.len > 0)) &&
     <div className="proj8085-calcinp-div">
       {DIGITS.map((digit) => (
         <div className="proj8085-inp-btn-div" key={digit}>
           <button onClick={() => handleDigitClick(digit)}>{digit}</button></div>
       ))}
       {!selectaddr.state && <div><button onClick={() => handleBtnSkip()}>Skip</button></div>}
     </div>}

   {(selectaddr.state && !selectgrp.state && !selectinstr.state) &&
     <div className="proj8085-grpinp-div">
       {Object.keys(INSTR_GRPS).map((grp) => (
         <div className="proj8085-grp-btn-div" key={grp}>
           <button onClick={() => handleGrpClick(grp)}>{grp}</button></div>
       ))}
     </div>}

   {(selectgrp.state && !selectinstr.state) &&
     <div className="proj8085-instrinp-div">
       {Object.entries(INSTR_GRPS[selectgrp.name]).map(([opcode, len]) => (
         <div className="proj8085-instr-btn-div" key={opcode}>
           <button onClick={() => handleInstrClick(opcode, len)}>{opcode}</button></div>
       ))}
     </div>}

   {(selectinstr.state && selectreg.state === 0) &&
     <div className="proj8085-reginp-div">
       {REGS.map((reg) => (
         <div className="proj8085-reg-btn-div" key={reg}>
           <button onClick={() => handleRegClick(reg, selectreg.num)}>{reg}</button></div>
       ))}
     </div>}

   {selectaddr.value &&
     <div className="proj8085-cancel-div">
       <button onClick={() => handleBtnCancel()}>Cancel</button></div>}
  </div>
  <div className="proj8085-btn-div">
    <div className="proj8085-sub-btn"><button onClick={()=> handleRunInstr()}
    >{`Submit`}</button></div>
 </div>
 <div className="proj8085-reset-btn"><button onClick={()=> handleClearInstr()}
    >{`Reset`}</button></div>
    <div className="proj8085-mem-div">

    </div>
    <div className="proj8085-tb-div">
      
    </div>
 </div>
</>)
}

export default Proj8085processor