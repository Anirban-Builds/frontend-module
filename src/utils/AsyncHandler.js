const AsyncHandler = (fn) => async(...args) => {
    try {
        return await fn(...args)
    } catch (error) {
        console.log("Error :", error)
        // return null
    }
}

export default AsyncHandler