import AsyncHandler from "./AsyncHandler"

const copyUtility = AsyncHandler(async(text)=>{
    await navigator.clipboard.writeText(text)
    return true
})

export default copyUtility