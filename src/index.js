/**
 * @author Allen Liu
 * @desc A library of cache based on localStorage that supports expired storage.
 */
(function(){
    var LS = function(obj) {
        if (obj instanceof LS) return obj
        if (!(this instanceof LS)) return new LS(obj)
        this.LSwrapped = obj;
    }
    if (typeof exports !== 'undefined') {
        if (typeof module !== 'undefined' && module.exports) {
            exports = module.exports = LS;
        }
        exports.LS = LS;
    } else {
        this.LS = LS;
    }
    /**
     * @desc: Get value from localStorage
     * @param: {String} key -> key name.(required)
     */
    LS.get = function(key) {
        var raw = window.localStorage.getItem(key);
        if (!raw) return;

        // Other applications may use the same storage. Leave unknown data intact.
        var obj;
        try {
            obj = JSON.parse(raw);
        } catch (error) {
            return;
        }
        if (obj === null || typeof obj !== 'object' ||
            obj.value === undefined || typeof obj.expires !== 'number') return;

        if (this.isExpired(obj.expires)) {
            this.remove(key);
            return;
        }
        return obj.value;
    }
    /**
     * @desc: Set value by localStorage
     * @param: {String} key -> key name.(required)
     * @param: {Any} value -> data value.(required)
     * @param: {Number} time -> expires time, unit is ms, such as passing 60000, that means 1 minute. No value, no expiration.(optional)
     */
    LS.set = function(key, value, time) {
        if (value === undefined) return
        var now = (new Date()).getTime();
        var expires = typeof time === 'number' && time > 0 ? now + time : -1;
        var obj = JSON.stringify({
            value: value,
            expires: expires
        });
        window.localStorage.setItem(key, obj)
    }
    /**
     * @desc: Remove data from localStorage
     * @param: {String} key -> key name.(required)
     */
    LS.remove = function(key) {
        window.localStorage.removeItem(key)
    }
    /**
     * @desc: Clear all localStorage keys for this origin
     */
    LS.clear = function() {
        window.localStorage.clear()
    }
    /**
     * @desc: Determine whether the current key is expired
     */
    LS.isExpired = function(expires) {
        //Expires time is never set
        if (expires === -1) return false
        return (new Date()).getTime() > expires
    }
}.call(this))
