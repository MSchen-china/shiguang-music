$(function () {
    // 商品id数组，对应下面4张专辑
    var productsID = [1, 2, 3, 4];

    // 遍历所有“加入购物车”按钮，index是当前按钮下标
    $(".productsBox button").each(function (index) {
        $(this).on("click", function () { add(productsID[index]); });
    });

    // 事件委托：删除当前商品行，支持动态新增的商品
    $("body").on("click", ".del", function () {
        $(this).closest(".item").remove();
        countTotalprice();
        return false;
    });

    // 全选/取消全选
    $(".selectAll").click(function () {
        var $cks = $("#listBox input[type=checkbox]");
        $cks.prop("checked", this.checked);
        countTotalprice();
    });

    // 删除选中的商品
    $("#delcheck").click(function () {
        var $cks = $("#listBox input[type=checkbox]");
        $cks.each(function () {
            if ($(this).is(":checked")) {
                $(this).closest(".item").remove();
            }
        });
        check();
        countTotalprice();
        return false;
    });

    // 单个商品复选框点击时，判断是否全选
    $("body").on("click", "input[name=check]", function () {
        check();
    });

    // 任意复选框点击，重新计算总价
    $("body").on("click", "input[type=checkbox]", function () {
        countTotalprice();
    });

    // 数量改变时，重新计算当前商品小计
    $("body").on("change", "input[type=number]", function () {
        subtotal($(this));
    });

    // 商品行移入、移出变色，对应章节追加效果
    $("body").on("mouseover", "#listBox .item", function () {
        $(this).css("background-color", "rgba(150,82,54,.08)");
    });
    $("body").on("mouseout", "#listBox .item", function () {
        $(this).css("background-color", "");
    });

    // 去结算：没有勾选商品时给出提示
    $(".countBox div:last").on("click", function () {
        var num = 0;
        $("#listBox input[name=check]").each(function () {
            if ($(this).is(":checked")) { num = num + 1; }
        });
        if (num == 0) {
            alert("请先勾选要结算的商品！");
            return;
        }
        var total = $("#totalprice").text();
        var pay = $("#payprice").text();
        alert("共选中了" + num + "种商品，商品合计￥" + total + "，优惠后应付￥" + pay + "。\n本次为课程演示，不产生真实订单。");
    });

    countTotalprice();
});

// 判断是不是所有商品都勾选了，自动控制两个全选框
function check() {
    var oInput = $("input[name=check]");
    var C = 0;
    for (var i = 0; i < oInput.length; i++) {
        if (oInput[i].checked == true) { C = C + 1; }
    }
    if (C == oInput.length && C != 0) {
        $(".selectAll").prop("checked", true);
    } else {
        $(".selectAll").prop("checked", false);
    }
    if (C == 0) { $(".selectAll").prop("checked", false); }
}

// 单行商品小计 = 单价 × 购买数量
function subtotal($this) {
    // 防止数量小于1，仍使用最基础的if判断
    if (parseInt($this.val()) < 1 || $this.val() == "") {
        $this.val(1);
    }
    var price = $this.closest(".item").find("span.price").text();
    var subtotal = $this.closest(".item").find("span.subtotal");
    var total = parseFloat(price) * parseInt($this.val());
    subtotal.html(total.toFixed(2));
    countTotalprice();
}

// 计算所有选中商品的合计总价
function countTotalprice() {
    var $cks = $("#listBox input[type=checkbox]");
    var totalprice = 0;
    $cks.each(function () {
        if ($(this).is(":checked")) {
            var price = $(this).closest(".item").find("span.subtotal").text();
            totalprice += parseFloat(price);
        }
    });
    $("#totalprice").html(totalprice.toFixed(2));
    countSelected();
    calcDiscount();
}

// 统计已选中的商品种数
function countSelected() {
    var $cks = $("#listBox input[type=checkbox]");
    var num = 0;
    $cks.each(function () {
        if ($(this).is(":checked")) { num = num + 1; }
    });
    $("#selectedTip").text("已选中" + num + "种商品");
}

// 购物优惠：满500减50，满300减30，满100减10
function calcDiscount() {
    var total = parseFloat($("#totalprice").text()) || 0;
    var discount = 0;
    var pay = 0;
    var rule = "";

    if (total >= 500) {
        discount = 50;
        rule = "满500减50";
    } else if (total >= 300) {
        discount = 30;
        rule = "满300减30";
    } else if (total >= 100) {
        discount = 10;
        rule = "满100减10";
    } else {
        discount = 0;
        rule = "未满100，无优惠";
    }
    pay = total - discount;
    if (pay < 0) { pay = 0; }

    $("#discountRule").text(rule);
    $("#discountprice").text(discount.toFixed(2));
    $("#payprice").text(pay.toFixed(2));
    if (discount > 0) {
        $("#discountTip").text("【" + rule + "】已优惠￥" + discount.toFixed(2));
    } else {
        $("#discountTip").text("【" + rule + "】");
    }
}

// 添加商品到购物车，重复商品只把数量加1
function add(productID) {
    switch (productID) {
        case 1:
            var $newPro = $("<div class='item'><div><input type='checkbox' name='check'></div><div><img src='images/cover-morning-etude.svg'></div><div>《晨光练习曲》数字专辑</div><div>¥<span class='price'>29.90</span></div><div><input type='number' value='1' min='1'></div><div>¥<span class='subtotal'>29.90</span></div><div><a href='#' class='del'>删除</a></div></div>");
            break;
        case 2:
            var $newPro = $("<div class='item'><div><input type='checkbox' name='check'></div><div><img src='images/cover-cloud-violin.svg'></div><div>《云端小提琴》数字专辑</div><div>¥<span class='price'>39.90</span></div><div><input type='number' value='1' min='1'></div><div>¥<span class='subtotal'>39.90</span></div><div><a href='#' class='del'>删除</a></div></div>");
            break;
        case 3:
            var $newPro = $("<div class='item'><div><input type='checkbox' name='check'></div><div><img src='images/cover-starlight-adagio.svg'></div><div>拾光轻音乐合集</div><div>¥<span class='price'>59.00</span></div><div><input type='number' value='1' min='1'></div><div>¥<span class='subtotal'>59.00</span></div><div><a href='#' class='del'>删除</a></div></div>");
            break;
        case 4:
            var $newPro = $("<div class='item'><div><input type='checkbox' name='check'></div><div><img src='images/cover-campus-box.svg'></div><div>校园八音盒音乐礼盒</div><div>¥<span class='price'>99.00</span></div><div><input type='number' value='1' min='1'></div><div>¥<span class='subtotal'>99.00</span></div><div><a href='#' class='del'>删除</a></div></div>");
            break;
    }

    var flag = 1;
    $(".item").each(function () {
        var productName = $(this).find("div:eq(2)").html();
        var newProductName = $newPro.find("div:eq(2)").html();
        if (productName == newProductName) {
            flag = 0;
            $(this).find("input[type='number']").val(function (n, c) {
                return parseInt(c) + 1;
            });
            subtotal($(this).find("input[type='number']"));
            return false;
        }
    });

    if (flag) {
        $("#listBox").append($newPro);
        countTotalprice();
    }
}
