const binarySearch = (arr,
                        x,
                        structType=false,
                        member="",
                        transformKey=false,
                        transformKeyFunc=null) => {
    let low = 0
    let high = arr.length - 1
    let mid
    while (high >= low) {
        mid = low + Math.floor((high - low) / 2)
        if (compareFunc(arr, mid, structType, member, transformKey, transformKeyFunc, x, "==")) {
            while(mid>=0 && compareFunc(arr, mid, structType, member, transformKey, transformKeyFunc, x, "=="))
                // backward walk to get the first matching element
            mid = mid-1
            return mid+1
        }
        if (compareFunc(arr, mid, structType, member, transformKey, transformKeyFunc, x, ">"))
            high = mid - 1
        else
            low = mid + 1;
    }
    return -1
}

const compareFunc = (arr, i, structType, member, transformKey, transformKeyFunc, x, compareBy)=>{
    const left =  structType ? transformKey ? transformKeyFunc(arr[i][member]):arr[i][member]: arr[i]
    const right = transformKey ? transformKeyFunc(x) : x
    if (compareBy === "=="){
        return left == right
    }
    else if(compareBy === "<"){
        return left < right
    }
    else if(compareBy === ">"){
        return left > right
    }
}

export default binarySearch

