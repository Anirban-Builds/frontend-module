import { useState, useEffect, useRef } from "react"
import { useNavigate} from "react-router-dom"
import { useUser } from "../contexts/UserContext"
import AsyncHandler from "../utils/AsyncHandler"
import Cancelbutton from "../components/common/Cancelbtn"
import Fileuploader from "../components/common/FileUploader"
import HandleRowScroll from "../utils/scrollToDiv"
import copyUtility from "../utils/copyUtil"
import binarySearch from "../utils/BinarySearch"
import { fileToBase64 } from "../utils/FileToBase64"
import { FileRender } from "../hooks/fileRender"
import { xhrUpload, xhrDownload } from "../utils/xhrFunctions"
import { saveFile, getFile, deleteFile, clearAllFiles } from "../utils/filecache"
import FileDownload from "../components/common/FileDownloader"
import { Overlay } from "../components/common/Overlaydiv"
import { PreviewFile } from "../components/common/renderpreview"
import PopupCard from "../components/common/popupCard"
import DOOR_IMG from "../assets/images/door.png"
import BACK_IMG from "../assets/images/back.png"
import PLUS_IMG from "../assets/images/plus.png"
import NEXT_IMG from "../assets/images/next.png"
import REPLY_IMG from "../assets/images/reply.png"
import DEL_IMG from "../assets/images/bin.png"
import COPY_IMG from "../assets/images/copy.png"
import EDIT_IMG from "../assets/images/edit.png"
import RESEND_IMG from "../assets/images/resend.png"
import HIDE_IMG from "../assets/images/hide.png"
import VIEW_IMG from "../assets/images/view.png"
import RESET_PNG from "../assets/images/reset.png"
import "./styles/projchtroom.css"
import { truncateFileName } from "../utils/TruncateFileName"

const ProjectChatroom = ({full, setPadding}) => {
    const [login, setLogin] = useState(false)
    const [enterroom, setEnterRoom] = useState(localStorage.getItem('enter') === 'true')
    const [loading, setLoading] = useState(new Array(8).fill(false))
    const [msg, setMsg] = useState("")
    const [msgarr, setMsgArr] = useState(JSON.parse(localStorage.getItem('msgarr'))|| [])
    const [showDropdown, setShowDropdown] = useState(null)
    const [typingUser, setTypingUser] = useState(null)
    const [replymsg, setReplyMsg] = useState({id : null, msg :"", username : "", index : null})
    const [editmsg, setEditMsg] = useState({state:false, id : null, index: null})
    const navigate = useNavigate()
    const {user} = useUser()
    const wsRef = useRef(null)
    const textareaRef = useRef(null)
    const [screenWidth, setScreenWidth] = useState(window.innerWidth)
    const bottomRef = useRef(null)
    const [file, setFile] = useState({state : false, link : null, object: null, type : null})
    const [filedropdown, setFileDropDown] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [downloadProgress, setDownloadProgress] = useState({})
    const cancelUploadRef = useRef(null)
    const cancelDownloadRef = useRef(null)
    const [submitstate, setSubmitstate] = useState(true)
    const [overlaystate, setOverlayState] = useState(false)
    const [previewUrl, setPreviewUrl] = useState({})
    const [previewMsg, setPreviewMsg] = useState(null)
    const normalmsgcnt =  useRef(Number(localStorage.getItem('normalmsgcnt'))||0)
    const [redactmsg, setRedactMsg] = useState({})
    const typingTimeoutRef = useRef(null)
    const typingUserRef = useRef(null)
    const [roomfull, setRoomFull] = useState(0)
    const usrnamelist = new Set(JSON.parse(localStorage.getItem('usrnamelist')) ||[])

    const HF_URL = "anirban0011-chatroom-app.hf.space"
    // const HF_URL = "localhost:7860"
    const IS_LOCAL = HF_URL.startsWith("localhost")
    const HTTP_BASE = `${IS_LOCAL ? "http" : "https"}://${HF_URL}`
    const WS_BASE = `${IS_LOCAL ? "ws" : "wss"}://${HF_URL}`

    useEffect(()=>{
        if(user.username) setLogin(true)
        if(user.authFailed) handleLeaveRoom()
    },[user])

    useEffect(() => {
        if(!enterroom) return
        if (wsRef.current) return
        if (!user.username) return
        const isReload = localStorage.getItem('enter') === 'true'
        handleEnterRoom(isReload)

    },[enterroom, user.username])

    useEffect(() => {
        const textarea = textareaRef.current
        if (textarea) {
            textarea.style.height = "auto"
            textarea.style.height = `${textarea.scrollHeight}px`
        }
    }, [msg])

    useEffect(() => {
    textareaRef.current?.focus()
    }, [enterroom])

    useEffect(() => {
    const handleResize = () => setScreenWidth(window.innerWidth)
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
    }, [])

    useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    // reload case
     const timeout = setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 300)

    return () => clearTimeout(timeout)
    }, [msgarr])


    const handleAccountLogin = AsyncHandler(async()=>{
        setLoading(prev => ({ ...prev, [0]: true }))
        navigate("/login?fromProject=chatroom-app")
        setLoading(prev => ({ ...prev, [0]: false }))
    })

    const handleEnterRoom = AsyncHandler(async (isReload = false)=>{
        setLoading(prev => ({ ...prev, [1]: true }))
        // check if room is full
        const res = await fetch(`${HTTP_BASE}/room`)
        const data = await res.json()
        if(data.data.full === "1"){
            setRoomFull(1)
            setLoading(prev => ({ ...prev, [1]: false }))
            return
        }
        if(roomfull) setRoomFull(0)
        setEnterRoom(true)
        localStorage.setItem('enter', true)
        setPadding(false)

        wsRef.current = new WebSocket(`${WS_BASE}/chat?username=${user.username}`)
        wsRef.current.onopen = () => {
            if (wsRef.current.readyState === WebSocket.OPEN) {
            console.log("web socket connected ✅")
            if(!user.username) return
            if(!usrnamelist.has(user.username)){
                wsRef.current.send(JSON.stringify({
                id : Date.now(),
                text: `${user.username} joined 🎉`,
                system : true,
                }))
           }
        usrnamelist.add(user.username)
        localStorage.setItem('usrnamelist', JSON.stringify([...usrnamelist]))
        }}

        if(!isReload){
        const sysMsg = {
        id : Date.now()+1,
        text:  `You joined 🎉`,
        system : true,}
        setMsgArr([sysMsg])
        localStorage.setItem('msgarr', JSON.stringify([sysMsg]))}
        wsRef.current.onmessage = (e) => {
            const data = JSON.parse(e.data)
               if (data.type === 'typing') {
                setTypingUser(data.user)
                typingUserRef.current = data.user
            }
            else if(data.type === 'edit'){
                if(typingUserRef.current) {
                    setTypingUser(null)
                    typingUserRef.current = null
                }
                setMsgArr(prevarr => {
                    let index
                    index = binarySearch(prevarr, data.id, true, "id")
                    if(index !==-1){while(index < prevarr.length && data.username !== prevarr[index].sender) index = index+1}
                    prevarr[index].text = data.text ? data.text : (prevarr[index].text ? "MESSAGE DELETED 🗑️": "")
                    if(data.file !== undefined && data.file !== null){
                        prevarr[index].file = data.file
                        if(prevarr[index].file && data.file && prevarr[index].fileLink !== data.fileLink){
                        prevarr[index].fileBlob = ""
                        setDownloadProgress(prev => ({...prev, [prevarr[index].id]: 0}))}
                        prevarr[index].fileLink = data.fileLink
                        prevarr[index].fileName = data.fileName
                        prevarr[index].fileType = data.fileType
                    }
                    prevarr[index].edited = true
                    prevarr[index].editTime = data.editTime
                    prevarr[index].editDate = data.editDate
                    const updatedArr = [...prevarr]
                    localStorage.setItem('msgarr', JSON.stringify(updatedArr))
                    return updatedArr
                })}
                else {
                // new message
                if(typingUserRef.current) {
                    setTypingUser(null)
                    typingUserRef.current = null
                }
                setMsgArr(prevarr => {
                    let index
                    if(data.reply){
                    index = binarySearch(prevarr, data.replyIndex, true, "id")
                    if(index !==-1){
                        while(index < prevarr.length && data.replyTo !== prevarr[index].sender)
                            index = index+1}
                }
                    const newMsg = {
                        id: data.id,
                        date : Date.now(),
                        reply : index ===-1 ? false:data.reply,
                        replyIndex : index,
                        text: data.text,
                        sender: data.username,
                        system : data.system,
                        edited : false,
                        file : data.file,
                        fileLink : data.fileLink,
                        fileName : data.fileName,
                        fileType : data.fileType,
                        mine: false, }
                    let updatedArr
                    setDownloadProgress(prev => ({...prev, [data.id]: 0}))
                    const lastDate = new Date(prevarr.at(-1)?.id).setHours(0,0,0,0)
                    const thisDate = new Date(newMsg.id)
                    if((!normalmsgcnt.current && !data.system) || (lastDate < thisDate.setHours(0,0,0,0))){
                        const sysMsg = {
                        id: data.id-1,
                        text : `Messages sent on ${thisDate.toLocaleDateString('en-GB')}`,
                        system : true,
                    }
                        updatedArr = [...prevarr, sysMsg, newMsg]
                    }
                    else {updatedArr = [...prevarr, newMsg]}
                    if(!data.system) {
                        normalmsgcnt.current +=1
                        localStorage.setItem('normalmsgcnt', normalmsgcnt.current)
                        usrnamelist.add(data.username)
                        localStorage.setItem('usrnamelist', JSON.stringify([...usrnamelist]))
                    }
                    localStorage.setItem('msgarr', JSON.stringify(updatedArr))
                    return updatedArr
                })}}
    setLoading(prev => ({ ...prev, [1]: false }))})

    const handleLeaveRoom = AsyncHandler(async()=>{
        setLoading(prev => ({ ...prev, [3]: true }))
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
        id : Date.now(),
        text:  `${user.username} left 👋🏻`,
        system : true, }))
        }
         if (wsRef.current) {
        wsRef.current.onclose = null
        wsRef.current.close()
        wsRef.current = null
        console.log("Connection fully closed ✅")
    }
        setEnterRoom(false)
        setMsg("")
        normalmsgcnt.current = 0
        setEditMsg({state:false, id : null, editType: null, index: null})
        setMsgArr([])
        if(filedropdown) setFileDropDown(false)
        setUploadProgress(0)
        setFile({state : false, link : null, object: null})
        localStorage.removeItem('enter')
        localStorage.removeItem('msgarr')
        localStorage.removeItem('color')
        localStorage.removeItem('normalmsgcnt')
        localStorage.removeItem('usrnamelist')
        await clearAllFiles('chatroom-app', 'files')
        setPadding(true)
        setLoading(prev => ({ ...prev, [3]: false }))})

    const handleSendMessage = AsyncHandler( async (resend=false, resendmsg=null)=>{
        setLoading(prev => ({ ...prev, [4]: true }))
        if(!msg.trim() && !file.state && !resend) return
        if(file.state) { if(!uploadProgress) return }
        const id = Date.now()
        const newMsg = {
        reply : resend ? resendmsg.reply : (replymsg.id ? true : false),
        replyIndex : resend ? resendmsg.replyIndex : replymsg.index,
        replyTo : resend ? resendmsg.replyTo : (replymsg.id ? replymsg.username : ""),
        file : resend ? resendmsg.file : file.state,
        fileBlob : resend ? resendmsg.fileBlob :file.blob,
        fileType : resend ? resendmsg.fileType :file.type,
        fileName :  resend ? resendmsg.fileName :file.name,
        fileLink :  resend ? resendmsg.fileLink :file.link,
        id: id+1,
        text: resend ? resendmsg.text: msg,
        sender: user.username,
        edited : false,
        system : false,
        date : Date.now(), }
        const lastDate = new Date(msgarr.at(-1)?.id).setHours(0,0,0,0)
        const thisDate = new Date(newMsg.id)
        let sysMsg
        let sentbysys = false
        if(lastDate < thisDate.setHours(0,0,0,0) || (!normalmsgcnt.current)){
            sentbysys = true
            sysMsg = {
                id: id,
                text : `Messages sent on ${thisDate.toLocaleDateString('en-GB')}`,
                system : true,
            }
        } // add system msg
        // send normal message
        wsRef.current.send(JSON.stringify({
        id :  newMsg.id, // resend old message as new message
        reply: newMsg.reply,
        replyIndex: resend ? msgarr[resendmsg.replyIndex].id : replymsg.id,
        replyTo : newMsg.replyTo,
        file : newMsg.file,
        fileLink : newMsg.fileLink,
        fileType : newMsg.fileType,
        fileName : newMsg.fileName,
        text: newMsg.text,
        username: user.username,
        system : false,
        // date will not be set here
        }))
        let fileToSave = file.object
        if(resend){
            fileToSave = await getFile(resendmsg.id, 'chatroom-app', 'files')
        }
        if (newMsg.file) {await saveFile(newMsg.id, fileToSave, 'chatroom-app', 'files')}
        const updArr = (sentbysys && !resend) ? [...msgarr, sysMsg, newMsg] : [...msgarr, newMsg]
        setMsgArr(updArr)
        setReplyMsg("")
        setFile({state : false, link : null, object : null, blob : null, type: null, name : null})
        const input = document.getElementById('projchatroom-photo-file')
        if (input) input.value = ""
        localStorage.setItem('msgarr', JSON.stringify(updArr))
        setMsg("")
        normalmsgcnt.current +=1
        localStorage.setItem('normalmsgcnt', normalmsgcnt.current)
        if(filedropdown) setFileDropDown(false)
        setUploadProgress(0)
        setSubmitstate(true)
        setLoading(prev => ({ ...prev, [4]: false }))
    })

    const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        if(editmsg.state){
            handleSaveEdit()
            return
        }
        handleSendMessage()
    }}

    const handleMsgReply = (m, index)=>{
        setShowDropdown(null)
        const msg = m.text ? m.text : ( m.file ? `📄 ${m.fileName}` : "REPLY")
        const username = m.sender
        const id = m.id
        setReplyMsg({id, msg, username, index})
        textareaRef.current?.focus()
    }

    const handleCopy = async (text) => {
        const res = await copyUtility(text)
        if(res) setShowDropdown(null)
    }

    const handleEdit = (state, msg, index)=>{
        const id = msg.id
        setEditMsg({state, id, index})
        setMsg(msgarr[index].text)
        setShowDropdown(null)
    }

    const handleSaveEdit = AsyncHandler(async ()=>{
        if(file.state && uploadProgress !== 100) return
        //edit date
        const editDate = new Date().toLocaleDateString('en-GB',
                                        { day: '2-digit', month: '2-digit' })
        //edit time
        const editTime = new Date().toLocaleTimeString('en-GB',
                                        { hour: '2-digit', minute: '2-digit'})
        wsRef.current.send(JSON.stringify({
        type : "edit",
        id : editmsg.id,
        text: msg, // if delete no change this will be null only
        username: user.username,
        file : file.state || msgarr[editmsg.index].file,
        fileLink : file.state ? file.link : msgarr[editmsg.index].fileLink,
        fileType : file.state ? file.type : msgarr[editmsg.index].fileType,
        fileName : file.state ? file.name : msgarr[editmsg.index].fileName,
        editDate : editDate,
        editTime : editTime,
        }))
        msgarr[editmsg.index].edited = true
        msgarr[editmsg.index].type = "edit"
        msgarr[editmsg.index].text = msg
        msgarr[editmsg.index].file = file.state || msgarr[editmsg.index].file
        msgarr[editmsg.index].fileBlob = file.blob || msgarr[editmsg.index].fileBlob
        msgarr[editmsg.index].fileType = file.state ? file.type : msgarr[editmsg.index].fileType,
        msgarr[editmsg.index].fileName = file.state ? file.name : msgarr[editmsg.index].fileName,
        msgarr[editmsg.index].fileLink = file.state ? file.link : msgarr[editmsg.index].fileLink
        msgarr[editmsg.index].editDate = editDate
        msgarr[editmsg.index].editTime = editTime
        if (file.state) {await saveFile(msgarr[editmsg.index].id, file.object, 'chatroom-app', 'files')}
        setMsgArr([...msgarr])
        setMsg("")
        setUploadProgress(0)
        setEditMsg({state : false, id : null, index : null})
        if(filedropdown) setFileDropDown(false)
        setSubmitstate(true)
        setFile({state : false, link : null, object : null, blob : null, type: null, name : null})
        localStorage.setItem('msgarr', JSON.stringify(msgarr))
    })

    const handleDelete = AsyncHandler(async (id, index)=>{
         // handle file delete only if user wants tho
        if (msgarr[index].file){
            const ok = await handleFileDelete(index)
            if(!ok) return
            await deleteFile(id, 'chatroom-app', 'files')
        }
        //edit date
        const editDate = new Date().toLocaleDateString('en-GB',
                                        { day: '2-digit', month: '2-digit' })
        //edit time
        const editTime = new Date().toLocaleTimeString('en-GB',
                                        { hour: '2-digit', minute: '2-digit'})
        wsRef.current.send(JSON.stringify({
            type: "edit",
            id: id,
            text: "",
            username: user.username,
            index: index,
            file : msgarr[index].file ? false : null,
            filename : "",
            fileLink : "",
            fileType : "",
            editDate : editDate,
            editTime : editTime,
        }))
        msgarr[index].edited = true
        msgarr[index].type = "edit"
        msgarr[index].text = "MESSAGE DELETED 🗑️"
        if(msgarr[index].file){
            msgarr[index].file= false,
            msgarr[index].fileName = "",
            msgarr[index].fileBlob = null,
            msgarr[index].fileLink = null,
            msgarr[index].editDate = editDate,
            msgarr[index].editTime = editTime
        }
        setShowDropdown(null)
        setMsgArr([...msgarr])
        setEditMsg({ state: false, id: null, index: null})
        localStorage.setItem('msgarr', JSON.stringify(msgarr))
        setLoading(prev => ({ ...prev, [2]: false }))
    })

    const handleFileUpload = AsyncHandler(async()=>{
        setSubmitstate(false)
        const formData = new FormData()
        formData.append('file', file.object)
        const data = await xhrUpload(`${HTTP_BASE}/upload`,
            formData,
            setUploadProgress,
            (cancelFn) => { cancelUploadRef.current = cancelFn }
        )
        // failure return route
        cancelUploadRef.current = null
        setFile(prev=> ({...prev, link : data.data.url, blob : true,
            type : file.object?.type, name: file.object?.name}))
    })

    const handleFileDownload = AsyncHandler(async (fileLink, index) => {
    const blob = await xhrDownload(
        `${fileLink}`,
        (percent) => {
        setDownloadProgress(prev => ({
            ...prev,
            [msgarr[index].id]: percent
        }))
    },
        (cancelFn) => { cancelDownloadRef.current = cancelFn }
    )

    // handle failure route
    await saveFile(msgarr[index].id, blob, 'chatroom-app', 'files')
    setMsgArr(prev => {
    const updated = [...prev]
    updated[index] = {
        ...updated[index],
        fileBlob: true
    }
    localStorage.setItem('msgarr', JSON.stringify(updated))
    return updated
    })
})

    const handleFileDelete = AsyncHandler(async (index) => {
        setLoading(prev => ({ ...prev, [2]: true }))
        const res = await fetch(`${HTTP_BASE}/delete`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: msgarr[index].fileLink })
        })
        const data = await res.json()
        if(data.status !== "success"){
            console.log("failed to delete file from server")
            setLoading(prev => ({ ...prev, [2]: false }))
            return false
        }
        if(data.status === "success") {

            return true
        }
})

const handleFileOpen = AsyncHandler(async (msg) => {
    if(!msg.fileBlob) return
    if (msg.fileType.startsWith("audio/")) return
    setPreviewMsg(msg)
    setOverlayState(true)
})

const handleResendMessage = (msg)=>{
    handleSendMessage(true, msg)
    setShowDropdown(null)
}

const handleFileSave = AsyncHandler(async (msg)=>{
    // loading buffer svg needed
    const link = document.createElement('a')
    const blobData = await getFile(msg.id, 'chatroom-app', 'files')
    if (!blobData) return
    const base64Url = await fileToBase64(blobData)
    link.href = base64Url
    link.download = msg.fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setShowDropdown(null)
})

const handleMsgRedact = (msg, index, undo=false) =>{
    //edit date
        const editDate = new Date().toLocaleDateString('en-GB',
                                        { day: '2-digit', month: '2-digit' })
    //edit time
    const editTime = new Date().toLocaleTimeString('en-GB',
                                    { hour: '2-digit', minute: '2-digit'})
    if(undo){
    wsRef.current.send(JSON.stringify({
    type : "edit",
    id : msg.id,
    text: msg.text, // if delete no change this will be null only
    username: user.username,
    // add file redaction support
    file : msg.file ? msg.file : false,
    fileBlob : null,
    fileLink : msg.file ? msg.fileLink : "",
    fileType : msg.file ? msg.fileType : "",
    fileName : msg.file ? msg.fileName : "",
    editDate : editDate,
    editTime : editTime
    }))
    setRedactMsg(prev=>({...prev, [msgarr[index].id]: false}))
    return
    }
    wsRef.current.send(JSON.stringify({
    type : "edit",
    id : msg.id,
    text: "MESSAGE REDACTED 😶‍🌫️", // if delete no change this will be null only
    username: user.username,
    file : false,
    fileBlob: null,
    fileLink : "",
    fileType : "",
    fileName : "",
    editDate : editDate,
    editTime : editTime,
    }))
    setRedactMsg(prev=>({...prev, [msgarr[index].id]: true}))
    setShowDropdown(null)
}

const handleInputChange = (e)=>{
    const value = e.target.value
    setMsg(value)
    wsRef.current.send(JSON.stringify({
        type : "typing",
        user : user.username,
    }))

    if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
    }
    typingTimeoutRef.current = setTimeout(() => {
        wsRef.current.send(JSON.stringify({
            type : "typing",
        }))
    }, 5000)
}

const getUserColor = (username) => {
    const colors = [
        '#FF3366', '#FF6B35', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF', '#FF477E', '#00F5D4',
        '#FF9F1C', '#06D6A0', '#EF233C', '#48CAE4','#F72585', '#7209B7', '#3A86FF', '#FB5607',
        '#38B000', '#FF006E', '#8338EC', '#FFBE0B'
    ]
    let hash = 0
    for (let i = 0; i < username.length; i++) {hash = username.charCodeAt(i) + ((hash << 5) - hash)}
    const color= colors[Math.abs(hash) % colors.length]
    localStorage.setItem('color', color)
}

const TruncateReply = (string)=>{
 const getScreenLength = screenWidth > 768 ? 200 : 50
 return string.length > getScreenLength ? string.slice(0, getScreenLength) + '...' : string
}


useEffect(()=>{
    if(!user.username) return
    getUserColor(user.username)
    }, [user])

    return( <>
    <div className={`projchatroom-main-div ${enterroom ? "enter": ""}`}>
    {overlaystate && <Overlay setState={setOverlayState}>
       {<PreviewFile msg={previewMsg} previewUrl={previewUrl}/>}
        </Overlay>}
    { !login && <div className="projchatroom-login-div">
        <button onClick={()=>{handleAccountLogin()}}>{ loading[0] ? <> Logging In...{' '}
            <svg className="spinner" viewBox="25 25 50 50">
                <circle cx="50" cy="50" r="20"/> </svg></>
             :"Login"}
        </button> </div>}
    { login && !enterroom && <div className="projchatroom-enter-div">
            {!roomfull ? <button onClick={()=>{handleEnterRoom()}}>{
            loading[1] ? <> Entering Room...{' '}
            <svg className="spinner" viewBox="25 25 50 50">
                <circle cx="50" cy="50" r="20"/> </svg></> :
            (<> Enter Room <img src={DOOR_IMG} alt="door" /></>)}
            </button> :
             <><div className="room-full">Room is Full 💯</div>
             <button onClick={()=>{handleEnterRoom()}}><img src={RESET_PNG}/>
            </button></>}
    </div>
    }
    { login && enterroom && <div className={`projchatroom-chat-div ${full ? "full" : ""}`}>
            <div className="header-div">
                <div className="leave-div">
                <button onClick={handleLeaveRoom}>
                {loading[3] ? <svg className="spinner" viewBox="25 25 50 50">
                <circle cx="50" cy="50" r="20"/> </svg> :<img src={DOOR_IMG}/>}
                </button>
                </div>
                {editmsg.state && <div className="edit-cancel-btn">
                <button onClick={()=>{
                    setMsg("")
                    setEditMsg({state:false, id : null, index: null})
                }}
                >Cancel Edit</button></div>}
                <div className="username-div">{`Username : ${user.username}`}</div>
                </div>
            <div className="main-div">
                {typingUser && (
                    <PopupCard
                        message={`${typingUserRef.current} is typing...`}
                        setpopupState={true} // typing is popup state
                        failure={false}
                        cancelbutton={false}
                        autopopdown= {false}
                    />
                )}
                <div className="msg-div">
                    {
                        msgarr.map((msg, i) => (
                        <div key={msg.id} id={`row ${msg.id}`}
                        className={`message ${msg.system ? "system" : msg.sender === user.username ? 'me' : ''}
                        ${editmsg.state && editmsg.id === msg.id ? 'editing' : ''}`}>
                            <div className="top-div">
                            {!msg.system && <div className="sender" style={{color : localStorage.getItem('color')}}>{msg.sender===user.username ? "me" : msg.sender}</div>}
                            { (!editmsg.state  && !msg.system) && <div className="more"><button
                            onClick={() => setShowDropdown(showDropdown === msg.id ? null : msg.id)}
                            ><img src={NEXT_IMG}
                            style={{transform: showDropdown === msg.id ? 'rotate(270deg)' : '',
                            transition: 'transform 0.3s ease'}}
                            /></button>
                                {(!editmsg.state  && !msg.system) && (showDropdown === msg.id && (
                                <div className="dropdown">
                                    { (msg.sender === user.username) && <p className="resend" onClick={()=>{handleResendMessage(msg)}}><img src={RESEND_IMG}/>Resend</p>}
                                    <p className="reply-img"
                                    onClick={()=>{handleMsgReply(msg, i)}}><img src={REPLY_IMG}/>Reply</p>
                                    <p onClick={()=>{handleCopy(msg.text)}}><img src={COPY_IMG}/>Copy</p>
                                    {(msg.sender === user.username) && <p onClick={()=>{handleEdit(true, msg, i)}}><img src={EDIT_IMG}/>Edit</p>}
                                    {(msg.sender === user.username) && <p onClick={()=>{handleMsgRedact(msg, i)}}><img src={HIDE_IMG}/> Redact</p>}
                                    {(msg.sender === user.username) && <p onClick={()=>{handleDelete(msg.id, i)}}><img src={DEL_IMG} />Delete</p>}
                                    {(msg.sender !== user.username) && msg.file && <p onClick={()=>{handleFileSave(msg)}}><img src ={BACK_IMG} style={{transform : "rotate(-90deg)"}}/>Save</p>}
                                </div>))}
                                </div>}
                            </div>
                            {msg.reply &&
                            <div className="reply" onClick={()=>{HandleRowScroll(msgarr[msg.replyIndex].id)}}>
                                 <div className="bar-div"></div>
                                <div className="text-div">{msgarr[msg.replyIndex].text ?
                                TruncateReply(msgarr[msg.replyIndex].text) :(msgarr[msg.replyIndex].file ? `📄 ${truncateFileName(msgarr[msg.replyIndex].fileName, 40)}` : "REPLY")}</div>
                            </div>}
                            {msg.file && (loading[2] ? <div className="file-del-div"> Deleting File...{' '}
                            <svg className="spinner" viewBox="25 25 50 50">
                            <circle cx="50" cy="50" r="20"/> </svg></div> :
                            <div className="file" onClick={()=>{handleFileOpen(msg)}}>{
                                msg.fileBlob ? <FileRender msg={msg}
                                previewUrl={previewUrl} setPreviewUrl={setPreviewUrl}/> :
                                <FileDownload
                                index={i}
                                msg={msg}
                                downloadstate={downloadProgress}
                                FileDownloadFunction={handleFileDownload}
                                cancelRef={cancelDownloadRef}
                                />}
                            </div>)}
                            {<div className="text">{msg.text}</div>}
                            {<div className="bottom-div">
                                {!msg.system && <div className="date">{new Date(msg.date).toLocaleTimeString('en-GB', {
                                hour: '2-digit', minute: '2-digit'})}</div>}
                                {redactmsg[msg.id] ? <div className="redact-div"><img src={VIEW_IMG} onClick={()=>{handleMsgRedact(msg, i, true)}}/></div>: ""}
                                {msg.edited && <div className="edit">EDITED</div>}
                                {msg.edited && <div className="edit-date">{msg.editDate}</div>}
                                {msg.edited && <div className="edit-time">{msg.editTime}</div>}
                                </div>} </div>))}
                        <div ref={bottomRef}></div></div>
                <div className={`text-div ${replymsg.msg ? "reply" : ""}`}>
                    {replymsg.msg && <div className="text-reply-div">
                        <div className="reply-inner-div" onClick={()=>{HandleRowScroll(replymsg.id)}}>
                        <div className="bar-div"></div>
                        <div className="reply-col-div">
                            <div >{TruncateReply(replymsg.msg)}</div>
                        </div>
                        <div className="reply-cancel-btn" onClick={(e) => e.stopPropagation()}><Cancelbutton
                        setState={setReplyMsg}
                        booltype={true}/></div>
                        </div></div>}
                    <div className="text-inner-div">
                    <div className="file-upload-div">
                    <button className="file-btn"
                    onClick={()=>{setFileDropDown(!filedropdown)}}
                    ><img src={PLUS_IMG}
                    style={{ transform: filedropdown ? 'rotate(45deg)' : '',
                    transition: 'transform 0.3s ease' }}
                    /></button>
                    </div>
                    {filedropdown && (<div className="file-dropdown">
                    <Fileuploader
                    file={file.object}
                    setState={(fileObj)=>{
                         if (!fileObj) {
                            setFile({ state: false, link: null, object: null })
                            return}
                        setFile({
                        state: true,
                        link: URL.createObjectURL(fileObj), // for uploader local link only
                        object: fileObj})}}
                    uploadText={"Files"}
                    inputId="projchatroom-photo-file"
                    fileUploadFunction={handleFileUpload}
                    fileUploadDeps={file.object}
                    uploadstate={uploadProgress}
                    cancelRef={cancelUploadRef}
                    submitState={submitstate}
                    accept="*/*"/>
                    </div>)}
                    <textarea
                    ref={textareaRef}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter message"
                    rows={1}
                    value={msg}
                    onChange={handleInputChange}/>
                    <button className="send-btn">
                    {loading[4] ? <svg className="spinner" viewBox="25 25 50 50">
                <circle cx="50" cy="50" r="20"/> </svg>:<img src={BACK_IMG} alt="->"
                    onClick={() =>{
                    if(editmsg.state){
                        handleSaveEdit()
                        return}
                    handleSendMessage()}}/>}
                    </button>
                    </div></div></div></div>}</div></>
)}

export default ProjectChatroom
