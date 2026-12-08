import { initializeApp }
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
}
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    getDatabase,
    ref,
    set,
    get,
    push,
    update,
    remove,
    onValue
}
from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


const firebaseConfig = {

    apiKey:
        "AIzaSyBFxMqJ7QjiYip9ZAi2cpTKCIeONbDPnGY",

    authDomain:
        "kushwaha-saag-sabzi.firebaseapp.com",

    databaseURL:
        "https://kushwaha-saag-sabzi-default-rtdb.firebaseio.com/",

    projectId:
        "kushwaha-saag-sabzi",

    storageBucket:
        "kushwaha-saag-sabzi.firebasestorage.app",

    messagingSenderId:
        "174560916399",

    appId:
        "1:174560916399:web:d8a941271be60a6f0ff55a"
};


const app =
    initializeApp(firebaseConfig);

const auth =
    getAuth(app);

const db =
    getDatabase(app);


const OWNER_UID =
    "6dzGk4gl7pNqiyneCSKCe2Hc5mo1";


const CLOUDINARY_CLOUD_NAME =
    "gwnyycxv";

const CLOUDINARY_UPLOAD_PRESET =
    "kushwaha_upload";


let products = {};

let cart =
    JSON.parse(
        localStorage.getItem(
            "kushwahaCart"
        ) || "{}"
    );

let paymentQR = "";

let currentUser = null;

let shopIsOpen = true;

let topSlides = [];

let currentTopSlide = 0;

let topSlideTimer = null;

const TOP_SLIDE_INTERVAL = 5000;


/* =========================================
   NORMALIZE PHONE
========================================= */

function normalizePhone(phone){

    let p =
        String(phone || "")
        .replace(/\D/g,"");

    if(
        p.startsWith("977") &&
        p.length === 13
    ){

        p =
            p.slice(3);

    }

    return p;

}


/* =========================================
   TOAST
========================================= */

window.showToast = function(message){

    const toast =
        document.getElementById("toast");

    toast.textContent =
        message;

    toast.classList.add("show");

    setTimeout(
        () => {
            toast.classList.remove("show");
        },
        3000
    );

};


/* =========================================
   ESCAPE HTML
========================================= */

function escapeHtml(value){

    if(
        value === undefined ||
        value === null
    ){

        return "";

    }

    return String(value)

        .replaceAll("&","&amp;")

        .replaceAll("<","&lt;")

        .replaceAll(">","&gt;")

        .replaceAll('"',"&quot;")

        .replaceAll("'","&#039;");

}


/* =========================================
   CART
========================================= */

function saveCart(){

    localStorage.setItem(
        "kushwahaCart",
        JSON.stringify(cart)
    );

    updateCartCount();

}


function updateCartCount(){

    let count = 0;

    Object.values(cart)
        .forEach(item => {

            count +=
                Number(
                    item.quantity || 0
                );

        });

    document.getElementById(
        "cartCount"
    ).textContent =
        count;

}


/* =========================================
   SIDEBAR
========================================= */

window.openSidebar = function(){

    document
        .getElementById("sidebar")
        .classList.add("open");

    document
        .getElementById("sidebarOverlay")
        .classList.add("show");

};


window.closeSidebar = function(){

    document
        .getElementById("sidebar")
        .classList.remove("open");

    document
        .getElementById("sidebarOverlay")
        .classList.remove("show");

};


/* =========================================
   SECTIONS
========================================= */

window.showProducts = function(){

    document.getElementById(
        "productsSection"
    ).style.display = "block";

    document.getElementById(
        "cartSection"
    ).style.display = "none";

    document.getElementById(
        "ordersSection"
    ).style.display = "none";

    window.scrollTo({
        top:0,
        behavior:"smooth"
    });

};


window.showCart = function(){

    document.getElementById(
        "productsSection"
    ).style.display = "none";

    document.getElementById(
        "cartSection"
    ).style.display = "block";

    document.getElementById(
        "ordersSection"
    ).style.display = "none";

    renderCart();

    window.scrollTo({
        top:0,
        behavior:"smooth"
    });

};


window.showOrders = function(){

    document.getElementById(
        "productsSection"
    ).style.display = "none";

    document.getElementById(
        "cartSection"
    ).style.display = "none";

    document.getElementById(
        "ordersSection"
    ).style.display = "block";

    window.scrollTo({
        top:0,
        behavior:"smooth"
    });

};


/* =========================================
   LOAD PRODUCTS
========================================= */

onValue(
    ref(
        db,
        "vegetableProducts"
    ),

    snapshot => {

        products =
            snapshot.val() || {};

        renderProducts();

        renderAdminProducts();

        const count =
            document.getElementById(
                "adminProductCount"
            );

        if(count){

            count.textContent =
                Object.keys(products).length;

        }

    },

    error => {

        console.error(error);

        document.getElementById(
            "productGrid"
        ).innerHTML =
            `
            <div class="loading">
                Unable to load products.
            </div>
            `;

    }
);


/* =========================================
   RENDER PRODUCTS
========================================= */

function renderProducts(){

    const grid =
        document.getElementById(
            "productGrid"
        );

    if(!grid)
        return;

    const search =
        document.getElementById(
            "searchInput"
        ).value
        .toLowerCase();

    let html = "";

    Object.entries(products)
        .forEach(
            ([id,p]) => {

                const name =
                    p.name || "";

                if(
                    search &&
                    !name
                        .toLowerCase()
                        .includes(search)
                ){

                    return;

                }

                const price =
                    Number(
                        p.price || 0
                    );

                const discount =
                    Number(
                        p.discount || 0
                    );

                const finalPrice =
                    price -
                    (
                        price *
                        discount /
                        100
                    );

                const image =
                    p.image ||
                    "https://via.placeholder.com/500x350?text=Vegetable";


                html += `

                <div class="product-card">

                    <img
                        class="product-image"
                        src="${escapeHtml(image)}"
                        onerror="this.src='https://via.placeholder.com/500x350?text=Vegetable'"
                    >

                    <div class="product-info">

                        <div class="product-name">
                            ${escapeHtml(name)}
                        </div>

                        <div class="product-description">
                            ${escapeHtml(
                                p.description || ""
                            )}
                        </div>

                        <span class="unit">
                            ${escapeHtml(
                                p.unit || "Kg"
                            )}
                        </span>

                        <div class="price">

                            Rs.
                            ${finalPrice.toFixed(2)}

                            ${
                                discount > 0
                                ?
                                `
                                <span class="old-price">
                                    Rs. ${price.toFixed(2)}
                                </span>

                                <span class="discount">
                                    ${discount}% OFF
                                </span>
                                `
                                :
                                ""
                            }

                        </div>

                        <button
                            class="add-btn"
                            onclick="addToCart('${id}')"
                            ${
                                shopIsOpen
                                ?
                                ""
                                :
                                'disabled style="background:#999;cursor:not-allowed;opacity:.75"'
                            }
                        >

                            ${
                                shopIsOpen
                                ?
                                "🛒 Add to Cart"
                                :
                                "🔒 Shop Closed"
                            }

                        </button>

                    </div>

                </div>

                `;

            }
        );


    if(!html){

        html =
            `
            <div class="loading">
                No products found.
            </div>
            `;

    }

    grid.innerHTML =
        html;

}


window.filterProducts = function(){

    renderProducts();

};


/* =========================================
   ADD TO CART
========================================= */

window.addToCart = function(id){

    if(!shopIsOpen){

        showToast(
            "Shop is currently closed. Cart is disabled."
        );

        return;

    }

    const p =
        products[id];

    if(!p)
        return;


    if(!cart[id]){

        cart[id] = {

            name:p.name,

            price:
                Number(
                    p.price || 0
                ),

            discount:
                Number(
                    p.discount || 0
                ),

            unit:
                p.unit || "Kg",

            quantity:1

        };

    }else{

        cart[id].quantity++;

    }


    saveCart();

    showToast(
        p.name +
        " added to cart"
    );

};


/* =========================================
   CHANGE CART QUANTITY
========================================= */

window.changeQty = function(
    id,
    amount
){

    if(!cart[id])
        return;

    cart[id].quantity +=
        amount;

    if(
        cart[id].quantity <= 0
    ){

        delete cart[id];

    }

    saveCart();

    renderCart();

};


/* =========================================
   RENDER CART
========================================= */

function renderCart(){

    const container =
        document.getElementById(
            "cartItems"
        );

    const entries =
        Object.entries(cart);

    if(entries.length === 0){

        container.innerHTML =
            `
            <div class="loading">
                Your cart is empty 🛒
            </div>
            `;

        document.getElementById(
            "cartTotal"
        ).textContent =
            "0";

        return;

    }


    let total = 0;

    let html = "";


    entries.forEach(
        ([id,item]) => {

            const price =
                Number(
                    item.price || 0
                );

            const discount =
                Number(
                    item.discount || 0
                );

            const finalPrice =
                price -
                (
                    price *
                    discount /
                    100
                );

            const subtotal =
                finalPrice *
                Number(
                    item.quantity || 0
                );


            total +=
                subtotal;


            html += `

            <div class="cart-item">

                <div class="cart-info">

                    <div class="cart-name">
                        ${escapeHtml(
                            item.name
                        )}
                    </div>

                    <div class="cart-price">
                        Rs.
                        ${finalPrice.toFixed(2)}
                        /
                        ${escapeHtml(
                            item.unit
                        )}
                    </div>

                </div>


                <div class="qty">

                    <button
                        onclick="changeQty('${id}',-1)"
                    >
                        −
                    </button>

                    <b>
                        ${item.quantity}
                    </b>

                    <button
                        onclick="changeQty('${id}',1)"
                    >
                        +
                    </button>

                </div>

            </div>

            `;

        }
    );


    container.innerHTML =
        html;

    document.getElementById(
        "cartTotal"
    ).textContent =
        total.toFixed(2);

}


/* =========================================
   CHECKOUT
========================================= */

window.openCheckout = function(){

    if(
        Object.keys(cart).length === 0
    ){

        showToast(
            "Your cart is empty."
        );

        return;

    }

    if(!shopIsOpen){

        showToast(
            "Shop is currently closed."
        );

        return;

    }

    document
        .getElementById(
            "checkoutModal"
        )
        .classList.add("show");

    loadPaymentQR();

    loadProfileIntoCheckout();

};


window.paymentChanged = function(){

    const method =
        document.getElementById(
            "paymentMethod"
        ).value;

    const area =
        document.getElementById(
            "paymentArea"
        );

    if(
        method === "COD" ||
        method === ""
    ){

        area.style.display =
            "none";

    }else{

        area.style.display =
            "block";

    }

};


/* =========================================
   PAYMENT QR
========================================= */

async function loadPaymentQR(){

    try{

        const snap =
            await get(
                ref(
                    db,
                    "vegetableSettings/paymentQR"
                )
            );

        paymentQR =
            snap.val() || "";

        const img =
            document.getElementById(
                "paymentQRImage"
            );

        const msg =
            document.getElementById(
                "noQRMessage"
            );

        if(paymentQR){

            img.src =
                paymentQR;

            img.style.display =
                "inline-block";

            msg.textContent =
                "";

        }else{

            img.style.display =
                "none";

            msg.textContent =
                "Payment QR has not been added yet.";

        }

    }catch(error){

        console.error(error);

    }

}


/* =========================================
   PROFILE INTO CHECKOUT
========================================= */

async function loadProfileIntoCheckout(){

    if(!currentUser)
        return;

    try{

        const snap =
            await get(
                ref(
                    db,
                    "users/" +
                    currentUser.uid
                )
            );

        const data =
            snap.val();

        if(!data)
            return;

        document.getElementById(
            "customerName"
        ).value =
            data.name || "";

        document.getElementById(
            "customerPhone"
        ).value =
            data.phone || "";

    }catch(error){

        console.error(error);

    }

}


/* =========================================
   GPS
========================================= */

window.getGPSLocation = function(){

    if(!navigator.geolocation){

        showToast(
            "GPS is not supported by this browser."
        );

        return;

    }

    showToast(
        "Getting your location..."
    );

    navigator.geolocation.getCurrentPosition(

        position => {

            const lat =
                position.coords.latitude;

            const lng =
                position.coords.longitude;

            const maps =
                `https://www.google.com/maps?q=${lat},${lng}`;

            document.getElementById(
                "customerLocation"
            ).value =
                maps;

            showToast(
                "GPS location added."
            );

        },

        error => {

            console.error(error);

            showToast(
                "Unable to get GPS location."
            );

        },

        {
            enableHighAccuracy:true,
            timeout:10000
        }

    );

};


/* =========================================
   CLOUDINARY
========================================= */

async function uploadToCloudinary(file){

    const formData =
        new FormData();

    formData.append(
        "file",
        file
    );

    formData.append(
        "upload_preset",
        CLOUDINARY_UPLOAD_PRESET
    );

    const response =
        await fetch(

            `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/upload`,

            {
                method:"POST",
                body:formData
            }

        );

    if(!response.ok){

        throw new Error(
            "Cloudinary upload failed"
        );

    }

    const data =
        await response.json();

    return data.secure_url;

}


/* =========================================
   PLACE ORDER
========================================= */

window.placeOrder = async function(){

    if(!shopIsOpen){

        showToast(
            "Shop is currently closed."
        );

        return;

    }

    const name =
        document.getElementById(
            "customerName"
        ).value.trim();

    const phone =
        document.getElementById(
            "customerPhone"
        ).value.trim();

    const buyerType =
        document.getElementById(
            "buyerType"
        ).value;

    const address =
        document.getElementById(
            "customerAddress"
        ).value.trim();

    const location =
        document.getElementById(
            "customerLocation"
        ).value.trim();

    const paymentMethod =
        document.getElementById(
            "paymentMethod"
        ).value;

    const screenshot =
        document.getElementById(
            "paymentScreenshot"
        ).files[0];


    if(
        !name ||
        !phone ||
        !buyerType ||
        !address ||
        !paymentMethod
    ){

        showToast(
            "Please fill all required fields."
        );

        return;

    }


    if(
        paymentMethod !== "COD" &&
        !screenshot
    ){

        showToast(
            "Please upload payment screenshot."
        );

        return;

    }


    try{

        showToast(
            "Placing order..."
        );

        let screenshotURL =
            "";

        if(screenshot){

            screenshotURL =
                await uploadToCloudinary(
                    screenshot
                );

        }


        let total =
            0;

        const orderItems =
            {};


        Object.entries(cart)
            .forEach(
                ([id,item]) => {

                    const price =
                        Number(
                            item.price || 0
                        );

                    const discount =
                        Number(
                            item.discount || 0
                        );

                    const finalPrice =
                        price -
                        (
                            price *
                            discount /
                            100
                        );

                    const quantity =
                        Number(
                            item.quantity || 0
                        );

                    const subtotal =
                        finalPrice *
                        quantity;

                    total +=
                        subtotal;

                    orderItems[id] = {

                        name:item.name,

                        unit:item.unit,

                        price:finalPrice,

                        quantity,

                        subtotal

                    };

                }
            );


        const orderRef =
            push(
                ref(
                    db,
                    "vegetableOrders"
                )
            );


        const orderData = {

            customerName:name,

            phone,

            buyerType,

            address,

            location,

            paymentMethod,

            paymentStatus:
                paymentMethod === "COD"
                ?
                "COD"
                :
                "Pending Verification",

            paymentScreenshot:
                screenshotURL,

            items:
                orderItems,

            total:
                Number(
                    total.toFixed(2)
                ),

            status:
                "Pending",

            createdAt:
                Date.now()

        };


        await set(
            orderRef,
            orderData
        );


        const trackingPhone =
            normalizePhone(
                phone
            );


        if(trackingPhone){

            await set(

                ref(
                    db,
                    "orderTracking/" +
                    trackingPhone +
                    "/" +
                    orderRef.key
                ),

                {

                    orderId:
                        orderRef.key,

                    customerName:
                        name,

                    items:
                        Object.values(
                            orderItems
                        ).map(
                            item => ({

                                name:
                                    item.name,

                                unit:
                                    item.unit,

                                price:
                                    Number(
                                        item.price || 0
                                    ),

                                quantity:
                                    Number(
                                        item.quantity || 0
                                    ),

                                subtotal:
                                    Number(
                                        item.subtotal || 0
                                    )

                            })
                        ),

                    status:
                        "Pending",

                    total:
                        Number(
                            total.toFixed(2)
                        ),

                    paymentMethod,

                    paymentStatus:
                        paymentMethod === "COD"
                        ?
                        "COD"
                        :
                        "Pending Verification",

                    createdAt:
                        orderData.createdAt

                }

            );

        }


        cart = {};

        saveCart();


        document
            .getElementById(
                "checkoutModal"
            )
            .classList.remove("show");


        showToast(
            "Order placed successfully!"
        );


        showOrders();


        document.getElementById(
            "orderPhone"
        ).value =
            phone;


        setTimeout(
            () => {
                loadCustomerOrders();
            },
            300
        );


    }catch(error){

        console.error(error);

        showToast(
            "Order failed. Please try again."
        );

    }

};


/* =========================================
   CUSTOMER ORDERS
========================================= */

window.loadCustomerOrders = async function(){

    const phone =
        document.getElementById(
            "orderPhone"
        ).value.trim();

    if(!phone){

        showToast(
            "Enter your phone number."
        );

        return;

    }

    const trackingPhone =
        normalizePhone(phone);

    if(!trackingPhone){

        showToast(
            "Enter a valid phone number."
        );

        return;

    }

    const list =
        document.getElementById(
            "ordersList"
        );

    list.innerHTML =
        `
        <div class="loading">
            Loading your orders...
        </div>
        `;


    try{

        const snap =
            await get(

                ref(
                    db,
                    "orderTracking/" +
                    trackingPhone
                )

            );


        const data =
            snap.val() || {};

        let html =
            "";


        Object.entries(data)

            .sort(
                (a,b) =>
                    Number(
                        b[1].createdAt || 0
                    ) -
                    Number(
                        a[1].createdAt || 0
                    )
            )

            .forEach(
                ([id,order]) => {

                    const status =
                        order.status ||
                        "Pending";


                    html += `

                    <div class="order-card">

                        <div class="order-top">

                            <div class="order-id">

                                Order #

                                ${escapeHtml(
                                    String(
                                        order.orderId ||
                                        id
                                    ).slice(-6)
                                )}

                            </div>

                            <span class="badge">

                                ${escapeHtml(
                                    status
                                )}

                            </span>

                        </div>


                        ${
                            order.customerName
                            ?
                            `
                            <div class="order-customer-name">

                                👤 Name:
                                ${escapeHtml(
                                    order.customerName
                                )}

                            </div>
                            `
                            :
                            ""
                        }


                        ${
                            Array.isArray(order.items) &&
                            order.items.length > 0
                            ?
                            `
                            <div class="order-products">

                                <div class="order-products-title">
                                    🥬 Products Ordered
                                </div>

                                ${
                                    order.items
                                    .map(
                                        item => `

                                        <div class="order-product-row">

                                            <span>

                                                ${escapeHtml(
                                                    item.name || ""
                                                )}

                                                ×

                                                ${Number(
                                                    item.quantity || 0
                                                )}

                                                ${escapeHtml(
                                                    item.unit || ""
                                                )}

                                            </span>

                                            <span>

                                                Rs.

                                                ${Number(
                                                    item.subtotal || 0
                                                ).toFixed(2)}

                                            </span>

                                        </div>

                                        `
                                    )
                                    .join("")
                                }

                            </div>
                            `
                            :
                            ""
                        }


                        <div class="order-details">

                            Date:
                            ${formatDate(
                                order.createdAt
                            )}

                            <br>

                            Total:
                            <b>
                                Rs.
                                ${Number(
                                    order.total || 0
                                ).toFixed(2)}
                            </b>

                            <br>

                            Payment:
                            ${escapeHtml(
                                order.paymentMethod || ""
                            )}

                            <br>

                            Payment Status:
                            ${escapeHtml(
                                order.paymentStatus || ""
                            )}

                        </div>

                    </div>

                    `;

                }
            );


        if(!html){

            html =
                `
                <p style="color:#777">
                    No orders found for this phone number.
                </p>
                `;

        }

        list.innerHTML =
            html;


    }catch(error){

        console.error(error);

        list.innerHTML =
            `
            <p style="color:red">
                Unable to load orders.
            </p>
            `;

    }

};


function formatDate(timestamp){

    if(!timestamp)
        return "";

    return new Date(timestamp)
        .toLocaleString();

}


/* =========================================
   PROFILE
========================================= */

window.showProfile = async function(){

    document
        .getElementById(
            "profileModal"
        )
        .classList.add("show");


    if(!currentUser)
        return;


    try{

        const snap =
            await get(
                ref(
                    db,
                    "users/" +
                    currentUser.uid
                )
            );

        const data =
            snap.val();

        if(data){

            document.getElementById(
                "profileName"
            ).value =
                data.name || "";

            document.getElementById(
                "profilePhone"
            ).value =
                data.phone || "";

        }

    }catch(error){

        console.error(error);

    }

};


window.saveProfile = async function(){

    if(!currentUser){

        showToast(
            "Please wait and try again."
        );

        return;

    }


    const name =
        document.getElementById(
            "profileName"
        ).value.trim();

    const phone =
        document.getElementById(
            "profilePhone"
        ).value.trim();


    try{

        await set(

            ref(
                db,
                "users/" +
                currentUser.uid
            ),

            {

                name,

                phone,

                updatedAt:
                    Date.now()

            }

        );


        showToast(
            "Profile saved."
        );


        closeModal(
            "profileModal"
        );


    }catch(error){

        console.error(error);

        showToast(
            "Unable to save profile."
        );

    }

};


/* =========================================
   CONTACT / ABOUT / MODAL
========================================= */

window.showContact = function(){

    document
        .getElementById(
            "contactModal"
        )
        .classList.add("show");

};


window.showAbout = function(){

    document
        .getElementById(
            "aboutModal"
        )
        .classList.add("show");

};


window.closeModal = function(id){

    document
        .getElementById(id)
        .classList.remove("show");

};


/* =========================================
   TOP IMAGE SLIDER
========================================= */

function renderTopSlider(){

    const track =
        document.getElementById(
            "topSliderTrack"
        );

    const dots =
        document.getElementById(
            "topSliderDots"
        );

    if(!track || !dots)
        return;


    if(!topSlides.length){

        track.innerHTML =
            `
            <div
                class="top-slider-empty"
                id="topSliderEmpty"
            >
                Fresh Kushwaha Saag Sabzi
            </div>
            `;

        dots.innerHTML =
            "";

        currentTopSlide =
            0;

        return;

    }


    track.innerHTML =
        topSlides
        .map(
            (url,index) => `

            <img
                class="top-slide ${
                    index === currentTopSlide
                    ?
                    "active"
                    :
                    ""
                }"
                src="${escapeHtml(url)}"
                alt="Kushwaha Saag Sabzi"
                onerror="this.style.display='none'"
            >

            `
        )
        .join("");


    dots.innerHTML =
        topSlides
        .map(
            (url,index) => `

            <button
                class="top-slider-dot ${
                    index === currentTopSlide
                    ?
                    "active"
                    :
                    ""
                }"
                onclick="goToTopSlide(${index})"
                aria-label="Slide ${index+1}"
            ></button>

            `
        )
        .join("");

}


window.goToTopSlide = function(index){

    if(!topSlides.length)
        return;

    currentTopSlide =
        (
            index +
            topSlides.length
        )
        %
        topSlides.length;

    renderTopSlider();

};


window.nextTopSlide = function(){

    if(
        topSlides.length > 1
    ){

        goToTopSlide(
            currentTopSlide + 1
        );

    }

};


window.previousTopSlide = function(){

    if(
        topSlides.length > 1
    ){

        goToTopSlide(
            currentTopSlide - 1
        );

    }

};


function startTopSlideTimer(){

    clearInterval(
        topSlideTimer
    );

    topSlideTimer =
        setInterval(
            () => {

                if(
                    topSlides.length > 1
                ){

                    nextTopSlide();

                }

            },
            TOP_SLIDE_INTERVAL
        );

}


function loadTopSlides(){

    onValue(

        ref(
            db,
            "vegetableSettings/topSlides"
        ),

        snapshot => {

            const data =
                snapshot.val();

            topSlides =
                Array.isArray(data)
                ?
                data.filter(Boolean)
                :
                Object.values(
                    data || {}
                ).filter(Boolean);

            topSlides =
                topSlides.slice(
                    0,
                    10
                );

            if(
                currentTopSlide >=
                topSlides.length
            ){

                currentTopSlide =
                    0;

            }

            renderTopSlider();

            renderAdminTopSlides();

            startTopSlideTimer();

        }

    );

}


function renderAdminTopSlides(){

    const box =
        document.getElementById(
            "adminTopSlides"
        );

    const count =
        document.getElementById(
            "topImageCount"
        );


    if(count){

        count.textContent =
            `${topSlides.length}/10 images uploaded`;

    }


    if(!box)
        return;


    if(!topSlides.length){

        box.innerHTML =
            `
            <div
                style="
                grid-column:1/-1;
                color:#777;
                font-size:12px;
                padding:8px 0;
                "
            >
                No top images uploaded yet.
            </div>
            `;

        return;

    }


    box.innerHTML =
        topSlides
        .map(
            (url,index) => `

            <div
                class="slide-admin-card"
            >

                <img
                    src="${escapeHtml(url)}"
                    alt="Top slide ${index+1}"
                >

                <button
                    class="slide-remove-btn"
                    onclick="removeTopSlide(${index})"
                    title="Remove"
                >
                    ×
                </button>

                <span>
                    Image ${index+1}
                </span>

            </div>

            `
        )
        .join("");

}


window.checkTopImageLimit = function(){

    const input =
        document.getElementById(
            "topImages"
        );

    const count =
        document.getElementById(
            "topImageCount"
        );

    if(!input)
        return;


    const available =
        Math.max(
            0,
            10 -
            topSlides.length
        );


    if(
        input.files.length >
        available
    ){

        showToast(
            `You can upload only ${available} more image(s). Maximum is 10.`
        );

        input.value =
            "";

        if(count){

            count.textContent =
                `${topSlides.length}/10 images uploaded`;

        }

        return;

    }


    if(count){

        count.textContent =
            `${topSlides.length}/10 uploaded • ${input.files.length} selected`;

    }

};


window.uploadTopImages =
    async function(){

        if(!isOwner())
            return;


        const input =
            document.getElementById(
                "topImages"
            );


        if(
            !input ||
            !input.files.length
        ){

            showToast(
                "Select top images first."
            );

            return;

        }


        if(
            topSlides.length +
            input.files.length >
            10
        ){

            showToast(
                "Maximum 10 top images are allowed."
            );

            return;

        }


        try{

            showToast(
                "Uploading top images..."
            );


            const urls =
                [];


            for(
                const file of
                Array.from(
                    input.files
                )
            ){

                urls.push(
                    await uploadToCloudinary(
                        file
                    )
                );

            }


            const updated =
                topSlides
                .concat(urls)
                .slice(
                    0,
                    10
                );


            await set(

                ref(
                    db,
                    "vegetableSettings/topSlides"
                ),

                updated

            );


            input.value =
                "";


            showToast(
                "Top images uploaded."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Top image upload failed."
            );

        }

    };


window.removeTopSlide =
    async function(index){

        if(!isOwner())
            return;


        if(
            index < 0 ||
            index >= topSlides.length
        ){

            return;

        }


        if(
            !confirm(
                "Remove this top image?"
            )
        ){

            return;

        }


        try{

            const updated =
                topSlides.filter(
                    (url,i) =>
                        i !== index
                );


            await set(

                ref(
                    db,
                    "vegetableSettings/topSlides"
                ),

                updated

            );


            if(
                currentTopSlide >=
                updated.length
            ){

                currentTopSlide =
                    0;

            }


            showToast(
                "Top image removed."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to remove top image."
            );

        }

    };


/* =========================================
   OWNER THREE PANELS
========================================= */

window.showOwnerPanel =
    function(panel){

        [
            "orders",
            "customize",
            "top"
        ]
        .forEach(
            name => {

                const first =
                    name
                    .charAt(0)
                    .toUpperCase();

                const rest =
                    name.slice(1);

                const panelEl =
                    document.getElementById(
                        "ownerPanel" +
                        first +
                        rest
                    );

                const navEl =
                    document.getElementById(
                        "ownerNav" +
                        first +
                        rest
                    );

                if(panelEl){

                    panelEl.classList.toggle(
                        "active",
                        name === panel
                    );

                }

                if(navEl){

                    navEl.classList.toggle(
                        "active",
                        name === panel
                    );

                }

            }
        );


        if(
            panel === "top"
        ){

            renderAdminTopSlides();

        }

    };


loadTopSlides();


/* =========================================
   OWNER LOGIN
========================================= */

window.openOwnerLogin = function(){

    document
        .getElementById(
            "ownerLoginModal"
        )
        .classList.add("show");

};


window.ownerLogin =
    async function(){

        const email =
            document.getElementById(
                "ownerEmail"
            ).value.trim();

        const password =
            document.getElementById(
                "ownerPassword"
            ).value;


        if(
            !email ||
            !password
        ){

            showToast(
                "Enter email and password."
            );

            return;

        }


        try{

            const result =
                await signInWithEmailAndPassword(
                    auth,
                    email,
                    password
                );


            if(
                result.user.uid !==
                OWNER_UID
            ){

                await signOut(
                    auth
                );

                showToast(
                    "This account is not the owner."
                );

                return;

            }


            closeModal(
                "ownerLoginModal"
            );


            openAdminDashboard();


        }catch(error){

            console.error(error);

            showToast(
                "Login failed. Check email/password."
            );

        }

    };


onAuthStateChanged(
    auth,
    user => {

        currentUser =
            user || null;

    }
);


/* =========================================
   OWNER DASHBOARD
========================================= */

async function openAdminDashboard(){

    document
        .getElementById(
            "adminModal"
        )
        .classList.add("show");


    showOwnerPanel(
        "orders"
    );


    loadAdminSettings();

    loadAdminOrders();

    renderAdminProducts();

}


async function loadAdminSettings(){

    try{

        const snap =
            await get(
                ref(
                    db,
                    "vegetableSettings"
                )
            );


        const data =
            snap.val() || {};


        document.getElementById(
            "settingShopName"
        ).value =
            data.shopName ||
            "Kushwaha Saag Sabzi Thok Fasal";


        document.getElementById(
            "settingPhone"
        ).value =
            data.phone ||
            "9804781218";


        document.getElementById(
            "settingAddress"
        ).value =
            data.address ||
            "";


        document.getElementById(
            "settingOpen"
        ).value =
            String(
                data.open !== false
            );


        const closedNote =
            document.getElementById(
                "closedShopNote"
            );


        if(closedNote){

            closedNote.style.display =
                data.open === false
                ?
                "block"
                :
                "none";

        }

    }catch(error){

        console.error(error);

    }

}


/* =========================================
   OPEN/CLOSED SELECT
========================================= */

document.addEventListener(
    "change",
    event => {

        if(
            event.target &&
            event.target.id ===
            "settingOpen"
        ){

            const note =
                document.getElementById(
                    "closedShopNote"
                );

            if(note){

                note.style.display =
                    event.target.value === "false"
                    ?
                    "block"
                    :
                    "none";

            }

        }

    }
);


/* =========================================
   SAVE SETTINGS
========================================= */

window.saveSettings =
    async function(){

        if(
            !currentUser ||
            currentUser.uid !==
            OWNER_UID
        ){

            showToast(
                "Owner access required."
            );

            return;

        }


        try{

            await update(

                ref(
                    db,
                    "vegetableSettings"
                ),

                {

                    shopName:
                        document.getElementById(
                            "settingShopName"
                        ).value.trim(),

                    phone:
                        document.getElementById(
                            "settingPhone"
                        ).value.trim(),

                    address:
                        document.getElementById(
                            "settingAddress"
                        ).value.trim(),

                    open:
                        document.getElementById(
                            "settingOpen"
                        ).value === "true"

                }

            );


            showToast(
                "Settings saved."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to save settings."
            );

        }

    };


/* =========================================
   LIVE WEBSITE SETTINGS
========================================= */

onValue(

    ref(
        db,
        "vegetableSettings"
    ),

    snapshot => {

        const data =
            snapshot.val() || {};


        const shopName =
            data.shopName ||
            "Kushwaha Saag Sabzi Thok Fasal";


        const headerTitle =
            document.getElementById(
                "headerShopTitle"
            );


        const heroTitle =
            document.getElementById(
                "heroShopTitle"
            );


        const sidebarTitle =
            document.getElementById(
                "sidebarShopTitle"
            );


        if(headerTitle){

            headerTitle.textContent =
                shopName.replace(
                    /\s+Thok Fasal\s*$/i,
                    ""
                );

        }


        if(heroTitle){

            heroTitle.textContent =
                shopName;

        }


        if(sidebarTitle){

            sidebarTitle.textContent =
                shopName.replace(
                    /\s+Thok Fasal\s*$/i,
                    ""
                );

        }


        document.title =
            shopName;


        const open =
            data.open !== false;


        shopIsOpen =
            open;


        renderProducts();


        const status =
            document.getElementById(
                "shopStatus"
            );


        status.textContent =
            open
            ?
            "● OPEN"
            :
            "● CLOSED";


        status.style.color =
            open
            ?
            "#16803a"
            :
            "#c62828";

    }

);


/* =========================================
   PAYMENT QR OWNER
========================================= */

window.uploadPaymentQR =
    async function(){

        if(!isOwner())
            return;


        const file =
            document.getElementById(
                "qrFile"
            ).files[0];


        if(!file){

            showToast(
                "Select a QR image first."
            );

            return;

        }


        try{

            showToast(
                "Uploading QR..."
            );


            const url =
                await uploadToCloudinary(
                    file
                );


            await set(

                ref(
                    db,
                    "vegetableSettings/paymentQR"
                ),

                url

            );


            paymentQR =
                url;


            showToast(
                "Payment QR updated."
            );


        }catch(error){

            console.error(error);

            showToast(
                "QR upload failed."
            );

        }

    };


window.removePaymentQR =
    async function(){

        if(!isOwner())
            return;


        try{

            await remove(

                ref(
                    db,
                    "vegetableSettings/paymentQR"
                )

            );


            showToast(
                "Payment QR removed."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to remove QR."
            );

        }

    };


/* =========================================
   ADD PRODUCT
========================================= */

window.addProduct =
    async function(){

        if(!isOwner())
            return;


        const name =
            document.getElementById(
                "productName"
            ).value.trim();


        const description =
            document.getElementById(
                "productDescription"
            ).value.trim();


        const unit =
            document.getElementById(
                "productUnit"
            ).value;


        const price =
            Number(
                document.getElementById(
                    "productPrice"
                ).value
            );


        const discount =
            Number(
                document.getElementById(
                    "productDiscount"
                ).value || 0
            );


        const file =
            document.getElementById(
                "productImage"
            ).files[0];


        if(
            !name ||
            !price
        ){

            showToast(
                "Enter product name and price."
            );

            return;

        }


        try{

            showToast(
                "Adding product..."
            );


            let image =
                "";


            if(file){

                image =
                    await uploadToCloudinary(
                        file
                    );

            }


            const productRef =
                push(
                    ref(
                        db,
                        "vegetableProducts"
                    )
                );


            await set(

                productRef,

                {

                    name,

                    description,

                    unit,

                    price,

                    discount:
                        Math.max(
                            0,
                            Math.min(
                                100,
                                discount
                            )
                        ),

                    image,

                    createdAt:
                        Date.now()

                }

            );


            document.getElementById(
                "productName"
            ).value =
                "";

            document.getElementById(
                "productDescription"
            ).value =
                "";

            document.getElementById(
                "productPrice"
            ).value =
                "";

            document.getElementById(
                "productDiscount"
            ).value =
                "0";

            document.getElementById(
                "productImage"
            ).value =
                "";


            showToast(
                "Product added successfully."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to add product."
            );

        }

    };


/* =========================================
   ADMIN PRODUCTS
========================================= */

function renderAdminProducts(){

    const box =
        document.getElementById(
            "adminProducts"
        );


    if(!box)
        return;


    const entries =
        Object.entries(
            products
        );


    if(entries.length === 0){

        box.innerHTML =
            `
            <p style="color:#777">
                No products.
            </p>
            `;

        return;

    }


    let html =
        "";


    entries.forEach(
        ([id,p]) => {

            html += `

            <div class="admin-product">

                <div>

                    <b>
                        ${escapeHtml(
                            p.name
                        )}
                    </b>

                    <br>

                    <small>

                        Rs.
                        ${Number(
                            p.price || 0
                        )}

                        /

                        ${escapeHtml(
                            p.unit || "Kg"
                        )}

                    </small>

                </div>


                <div class="admin-actions">

                    <button
                        class="small-btn edit-btn"
                        onclick="editProduct('${id}')"
                    >
                        Edit
                    </button>


                    <button
                        class="small-btn delete-btn"
                        onclick="deleteProduct('${id}')"
                    >
                        Delete
                    </button>

                </div>

            </div>

            `;

        }
    );


    box.innerHTML =
        html;

}


window.editProduct =
    async function(id){

        if(!isOwner())
            return;


        const p =
            products[id];


        if(!p)
            return;


        const name =
            prompt(
                "Product name:",
                p.name || ""
            );


        if(name === null)
            return;


        const price =
            prompt(
                "Price:",
                p.price || 0
            );


        if(price === null)
            return;


        const discount =
            prompt(
                "Discount %:",
                p.discount || 0
            );


        if(discount === null)
            return;


        try{

            await update(

                ref(
                    db,
                    "vegetableProducts/" +
                    id
                ),

                {

                    name:
                        name.trim(),

                    price:
                        Number(price),

                    discount:
                        Number(discount)

                }

            );


            showToast(
                "Product updated."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to update product."
            );

        }

    };


window.deleteProduct =
    async function(id){

        if(!isOwner())
            return;


        if(
            !confirm(
                "Delete this product?"
            )
        ){

            return;

        }


        try{

            await remove(

                ref(
                    db,
                    "vegetableProducts/" +
                    id
                )

            );


            delete cart[id];

            saveCart();


            showToast(
                "Product deleted."
            );


        }catch(error){

            console.error(error);

            showToast(
                "Unable to delete product."
            );

        }

    };


/* =========================================
   ADMIN ORDERS
========================================= */

async function loadAdminOrders(){

    if(!isOwner())
        return;


    try{

        const snap =
            await get(
                ref(
                    db,
                    "vegetableOrders"
                )
            );


        const data =
            snap.val() || {};


        document.getElementById(
            "adminOrderCount"
        ).textContent =
            Object.keys(data).length;


        const box =
            document.getElementById(
                "adminOrders"
            );


        let html =
            "";


        Object.entries(data)
            .reverse()
            .forEach(
                ([id,order]) => {

                    const status =
                        order.status ||
                        "Pending";


                    html += `

                    <div class="order-card">

                        <div class="order-top">

                            <div>

                                <b>
                                    Order #${id.slice(-6)}
                                </b>

                                <br>

                                <small>
                                    ${escapeHtml(
                                        order.customerName ||
                                        ""
                                    )}
                                </small>

                            </div>

                            <span class="badge">

                                ${escapeHtml(
                                    status
                                )}

                            </span>

                        </div>


                        <div class="order-details">

                            📞
                            ${escapeHtml(
                                order.phone ||
                                ""
                            )}

                            <br>

                            📍
                            ${escapeHtml(
                                order.address ||
                                ""
                            )}

                            <br>

                            Buyer:
                            ${escapeHtml(
                                order.buyerType ||
                                ""
                            )}

                            <br>

                            Payment:
                            ${escapeHtml(
                                order.paymentMethod ||
                                ""
                            )}

                            <br>

                            Total:
                            <b>
                                Rs.
                                ${Number(
                                    order.total ||
                                    0
                                ).toFixed(2)}
                            </b>

                        </div>


                        ${
                            order.paymentScreenshot
                            ?
                            `
                            <a
                                href="${escapeHtml(
                                    order.paymentScreenshot
                                )}"
                                target="_blank"
                                style="
                                display:inline-block;
                                margin-top:8px;
                                color:#16803a;
                                font-weight:bold;
                                "
                            >
                                🧾 View Payment Screenshot
                            </a>
                            `
                            :
                            ""
                        }


                        <select

                            style="
                            width:100%;
                            margin-top:10px;
                            padding:9px;
                            border:1px solid #ddd;
                            border-radius:8px;
                            "

                            onchange="
                                updateOrderStatus(
                                    '${id}',
                                    this.value
                                )
                            "
                        >

                            <option
                                value="Pending"
                                ${
                                    status === "Pending"
                                    ?
                                    "selected"
                                    :
                                    ""
                                }
                            >
                                Pending
                            </option>


                            <option
                                value="Accepted"
                                ${
                                    status === "Accepted"
                                    ?
                                    "selected"
                                    :
                                    ""
                                }
                            >
                                Accepted
                            </option>


                            <option
                                value="Preparing"
                                ${
                                    status === "Preparing"
                                    ?
                                    "selected"
                                    :
                                    ""
                                }
                            >
                                Preparing
                            </option>


                            <option
                                value="Completed"
                                ${
                                    status === "Completed"
                                    ?
                                    "selected"
                                    :
                                    ""
                                }
                            >
                                Completed
                            </option>


                            <option
                                value="Cancelled"
                                ${
                                    status === "Cancelled"
                                    ?
                                    "selected"
                                    :
                                    ""
                                }
                            >
                                Cancelled
                            </option>

                        </select>


                        <button
                            class="secondary-btn"
                            onclick="verifyPayment('${id}')"
                        >
                            ✅ Verify Payment
                        </button>


                        ${
                            status === "Completed"
                            ?
                            `
                            <button
                                class="delete-order-btn"
                                onclick="deleteCompletedOrder('${id}')"
                            >
                                🗑️ Delete Completed Order
                            </button>
                            `
                            :
                            ""
                        }

                    </div>

                    `;

                }
            );


        box.innerHTML =
            html ||
            `
            <p style="color:#777">
                No orders yet.
            </p>
            `;


    }catch(error){

        console.error(error);

    }

}


/* =========================================
   DELETE COMPLETED ORDER
========================================= */

window.deleteCompletedOrder =
    async function(id){

        if(!isOwner())
            return;


        try{

            const orderSnapshot =
                await get(

                    ref(
                        db,
                        "vegetableOrders/" +
                        id
                    )

                );


            const order =
                orderSnapshot.val();


            if(!order){

                showToast(
                    "Order not found."
                );

                return;

            }


            if(
                order.status !==
                "Completed"
            ){

                showToast(
                    "Only completed orders can be deleted."
                );

                return;

            }


            if(
                !confirm(
                    "Delete this completed order permanently?"
                )
            ){

                return;

            }


            await remove(

                ref(
                    db,
                    "vegetableOrders/" +
                    id
                )

            );


            const trackingPhone =
                normalizePhone(
                    order.phone
                );


            if(trackingPhone){

                await remove(

                    ref(
                        db,
                        "orderTracking/" +
                        trackingPhone +
                        "/" +
                        id
                    )

                );

            }


            showToast(
                "Completed order deleted."
            );


            loadAdminOrders();


        }catch(error){

            console.error(error);

            showToast(
                "Unable to delete order."
            );

        }

    };


/* =========================================
   ORDER STATUS
========================================= */

window.updateOrderStatus =
    async function(
        id,
        status
    ){

        if(!isOwner())
            return;


        try{

            const orderSnapshot =
                await get(

                    ref(
                        db,
                        "vegetableOrders/" +
                        id
                    )

                );


            const order =
                orderSnapshot.val();


            if(!order){

                showToast(
                    "Order not found."
                );

                return;

            }


            await update(

                ref(
                    db,
                    "vegetableOrders/" +
                    id
                ),

                {
                    status
                }

            );


            const trackingPhone =
                normalizePhone(
                    order.phone
                );


            if(trackingPhone){

                await update(

                    ref(
                        db,
                        "orderTracking/" +
                        trackingPhone +
                        "/" +
                        id
                    ),

                    {
                        status
                    }

                );

            }


            showToast(
                "Order status updated."
            );


            loadAdminOrders();


        }catch(error){

            console.error(error);

            showToast(
                "Unable to update order."
            );

        }

    };


/* =========================================
   VERIFY PAYMENT
========================================= */

window.verifyPayment =
    async function(id){

        if(!isOwner())
            return;


        try{

            const orderSnapshot =
                await get(

                    ref(
                        db,
                        "vegetableOrders/" +
                        id
                    )

                );


            const order =
                orderSnapshot.val();


            if(!order){

                showToast(
                    "Order not found."
                );

                return;

            }


            await update(

                ref(
                    db,
                    "vegetableOrders/" +
                    id
                ),

                {
                    paymentStatus:
                        "Verified"
                }

            );


            const trackingPhone =
                normalizePhone(
                    order.phone
                );


            if(trackingPhone){

                await update(

                    ref(
                        db,
                        "orderTracking/" +
                        trackingPhone +
                        "/" +
                        id
                    ),

                    {
                        paymentStatus:
                            "Verified"
                    }

                );

            }


            showToast(
                "Payment verified."
            );


            loadAdminOrders();


        }catch(error){

            console.error(error);

            showToast(
                "Unable to verify payment."
            );

        }

    };


/* =========================================
   OWNER CHECK
========================================= */

function isOwner(){

    if(
        !currentUser ||
        currentUser.uid !==
        OWNER_UID
    ){

        showToast(
            "Owner access required."
        );

        return false;

    }

    return true;

}


/* =========================================
   OWNER LOGOUT
========================================= */

window.ownerLogout =
    async function(){

        try{

            await signOut(
                auth
            );


            closeModal(
                "adminModal"
            );


            showToast(
                "Owner logged out."
            );


        }catch(error){

            console.error(error);

        }

    };


/* =========================================
   INITIAL
========================================= */

updateCartCount();

renderCart();