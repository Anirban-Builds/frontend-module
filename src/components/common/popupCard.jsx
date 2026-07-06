import { useEffect } from "react"
import Cancelbutton from "./Cancelbtn"
import "../../styles/component/popupcard.css"

const PopupCard = ({message,
                    setpopupState,
                    failure=false,
                    cancelbutton = true,
                    autopopdown = true}) => {
    useEffect(
        () => {
            if (!autopopdown) return
            const timer = setTimeout(() =>{setpopupState(false)}, 5500)
            return () => {clearTimeout(timer)}
        },[])

    return(
        <>
        <div className={` popupcard ${!failure ? 'success' : 'fail'}`}>
            {message}
           {cancelbutton && <Cancelbutton
            setState={setpopupState}
            booltype={true}
            />}
        </div>
        </>

    )

}

export default PopupCard